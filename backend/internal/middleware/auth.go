// Package middleware contains code that runs before (or around) handlers:
// authentication, the admin check, CORS, request logging and panic recovery.
package middleware

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"ecommerce-backend/internal/apperr"
	"ecommerce-backend/internal/auth"
	"ecommerce-backend/internal/httpx"
	"ecommerce-backend/internal/tenant"
)

// AccountLookup returns a user's current auth.AccountInfo (sql.ErrNoRows if the
// user does not exist). The user repository implements it; tests use a fake.
type AccountLookup interface {
	AuthInfo(ctx context.Context, userID int64) (auth.AccountInfo, error)
}

// Authenticate requires a valid "Authorization: Bearer <token>" header.
//
// Steps:
//  1. read and split the header
//  2. verify the token (signature, algorithm, issuer, expiry) and that it was
//     issued by the store of this request's host
//  3. look the user up in the database: they must still exist and be active
//     (so deactivating an account locks it out immediately, even with a valid
//     token) and we read their CURRENT role
//  4. the token's version must equal users.token_version: changing or
//     resetting the password, or "log out everywhere", raises the version and
//     so revokes every token issued before
//  5. store auth.Identity in the request context for the handlers
func Authenticate(tokens *auth.TokenManager, accounts AccountLookup) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			header := strings.TrimSpace(r.Header.Get("Authorization"))
			if header == "" {
				httpx.WriteError(w, r, apperr.Unauthorized("missing authorization token"))
				return
			}
			scheme, token, ok := strings.Cut(header, " ")
			token = strings.TrimSpace(token)
			if !ok || !strings.EqualFold(scheme, "Bearer") || token == "" {
				httpx.WriteError(w, r, apperr.Unauthorized("authorization header must be: Bearer <token>"))
				return
			}

			claims, err := tokens.Parse(token)
			if err != nil {
				httpx.WriteError(w, r, apperr.Unauthorized("invalid or expired token"))
				return
			}
			// A token only works on the store that issued it. (The lookup below
			// would fail anyway - row-level security hides other stores'
			// users - but a clear check here costs nothing.)
			if claims.StoreID != tenant.ID(r.Context()) {
				httpx.WriteError(w, r, apperr.Unauthorized("this login belongs to another store; please log in here"))
				return
			}
			userID, version := claims.UserID, claims.Version

			info, err := accounts.AuthInfo(r.Context(), userID)
			if errors.Is(err, sql.ErrNoRows) || (err == nil && !info.Active) {
				httpx.WriteError(w, r, apperr.Unauthorized("account is inactive or does not exist"))
				return
			}
			if err != nil {
				httpx.WriteError(w, r, err)
				return
			}
			if version != info.TokenVersion {
				httpx.WriteError(w, r, apperr.Unauthorized("this login has been revoked; please log in again"))
				return
			}

			ctx := auth.WithIdentity(r.Context(), auth.Identity{UserID: userID, Role: info.Role, EmailVerified: info.EmailVerified})
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// RequireAdmin must run after Authenticate. It rejects non-admins with 403.
func RequireAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id, ok := auth.FromContext(r.Context())
		if !ok {
			httpx.WriteError(w, r, apperr.Unauthorized("authentication required"))
			return
		}
		if !id.IsAdmin() {
			httpx.WriteError(w, r, apperr.Forbidden("administrator access required"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

// RequireSuperAdmin must run after Authenticate. It lets only the store owner
// (super_admin) through: store settings and domains. Other users get 403.
func RequireSuperAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id, ok := auth.FromContext(r.Context())
		if !ok {
			httpx.WriteError(w, r, apperr.Unauthorized("authentication required"))
			return
		}
		if !id.IsSuperAdmin() {
			httpx.WriteError(w, r, apperr.Forbidden("only the store owner (super admin) can do this"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

// RequireVerifiedEmail must run after Authenticate. It stops customers whose
// email address is not confirmed yet (403), e.g. before placing an order.
// Admins are never blocked.
func RequireVerifiedEmail(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id, ok := auth.FromContext(r.Context())
		if !ok {
			httpx.WriteError(w, r, apperr.Unauthorized("authentication required"))
			return
		}
		if !id.EmailVerified && !id.IsAdmin() {
			httpx.WriteError(w, r, apperr.Forbidden("please confirm your email address first; we sent you a link (you can ask for a new one in your profile)"))
			return
		}
		next.ServeHTTP(w, r)
	})
}
