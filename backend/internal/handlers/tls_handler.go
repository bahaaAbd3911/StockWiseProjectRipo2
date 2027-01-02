package handlers

import (
	"net/http"

	"ecommerce-backend/internal/tenant"
)

// TLSHandler answers the HTTPS check Caddy makes before it gets a certificate.
type TLSHandler struct {
	resolver     *tenant.Resolver
	platformHost string
}

func NewTLSHandler(resolver *tenant.Resolver, platformHost string) *TLSHandler {
	return &TLSHandler{resolver: resolver, platformHost: platformHost}
}

// Check: GET /internal/tls-check?domain=... (Caddy's on-demand TLS "ask").
// 200 = issue a certificate for this host, 404 = refuse. Only hosts the
// platform really serves pass, so nobody can make the server request
// certificates for random names.
func (h *TLSHandler) Check(w http.ResponseWriter, r *http.Request) error {
	ok, err := h.resolver.IsServed(r.Context(), r.URL.Query().Get("domain"), h.platformHost)
	if err != nil {
		return err
	}
	if !ok {
		w.WriteHeader(http.StatusNotFound)
		return nil
	}
	w.WriteHeader(http.StatusOK)
	return nil
}
