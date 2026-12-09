package services

import (
	"context"
	"strings"

	"ecommerce-backend/internal/apperr"
	"ecommerce-backend/internal/auth"
	"ecommerce-backend/internal/models"
	"ecommerce-backend/internal/repository"
	"ecommerce-backend/internal/validators"

	"golang.org/x/crypto/bcrypt"
)

// AdminUserService is user management for staff. Rules:
//   - Admins manage customers only. Staff accounts (admin and super_admin) can
//     be created, changed or deleted only by a super admin (the store owner).
//   - Nobody can demote, deactivate or delete their own account here.
//   - The last active super admin can never be removed, so the store always
//     has an owner.
type AdminUserService struct {
	users     *repository.AdminUserRepository
	orders    *repository.OrderRepository
	favorites *repository.FavoriteRepository
}

func NewAdminUserService(users *repository.AdminUserRepository, orders *repository.OrderRepository,
	favorites *repository.FavoriteRepository) *AdminUserService {
	return &AdminUserService{users: users, orders: orders, favorites: favorites}
}

func (s *AdminUserService) List(ctx context.Context, f models.AdminUserFilter) (models.Page[models.AdminUser], error) {
	f.Search = strings.TrimSpace(f.Search)
	f.Role = strings.ToLower(strings.TrimSpace(f.Role))
	if f.Role != "" && !auth.ValidRole(f.Role) {
		return models.Page[models.AdminUser]{}, validators.FieldError("role", "must be customer, admin or super_admin")
	}
	return s.users.List(ctx, f)
}

func (s *AdminUserService) Details(ctx context.Context, id int64) (models.AdminUserDetails, error) {
	u, err := s.users.Get(ctx, id)
	if err != nil {
		return models.AdminUserDetails{}, err
	}
	orders, err := s.orders.ListForUser(ctx, id)
	if err != nil {
		return models.AdminUserDetails{}, err
	}
	favorites, err := s.favorites.List(ctx, id)
	if err != nil {
		return models.AdminUserDetails{}, err
	}
	return models.AdminUserDetails{User: u, Orders: orders, Favorites: favorites}, nil
}

func (s *AdminUserService) Create(ctx context.Context, actor auth.Identity, in models.AdminUserInput) (models.AdminUser, error) {
	if err := validators.ValidateAdminUser(&in, true); err != nil {
		return models.AdminUser{}, err
	}
	if auth.IsStaffRole(in.Role) && !actor.IsSuperAdmin() {
		return models.AdminUser{}, errOwnerOnly
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		return models.AdminUser{}, err
	}
	id, err := s.users.Create(ctx, in, string(hash))
	if err != nil {
		return models.AdminUser{}, err
	}
	return s.users.Get(ctx, id)
}

func (s *AdminUserService) Update(ctx context.Context, actor auth.Identity, id int64, in models.AdminUserInput) (models.AdminUser, error) {
	if err := validators.ValidateAdminUser(&in, false); err != nil {
		return models.AdminUser{}, err
	}
	current, err := s.users.Get(ctx, id)
	if err != nil {
		return models.AdminUser{}, err
	}
	if (auth.IsStaffRole(current.Role) || auth.IsStaffRole(in.Role)) && !actor.IsSuperAdmin() {
		return models.AdminUser{}, errOwnerOnly
	}
	deactivating := in.IsActive != nil && !*in.IsActive
	if id == actor.UserID && (in.Role != current.Role || deactivating) {
		return models.AdminUser{}, apperr.Conflict("you cannot change your own role or deactivate your own account")
	}
	if current.Role == auth.RoleSuperAdmin && current.IsActive && (in.Role != auth.RoleSuperAdmin || deactivating) {
		if err := s.keepOneOwner(ctx, id); err != nil {
			return models.AdminUser{}, err
		}
	}
	var hash *string
	if in.Password != "" {
		h, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
		if err != nil {
			return models.AdminUser{}, err
		}
		hs := string(h)
		hash = &hs
	}
	if err := s.users.Update(ctx, id, in, hash); err != nil {
		return models.AdminUser{}, err
	}
	return s.users.Get(ctx, id)
}

// Delete removes the account, or deactivates it when it has orders. Returns
// the message to show.
func (s *AdminUserService) Delete(ctx context.Context, actor auth.Identity, id int64) (string, error) {
	if id == actor.UserID {
		return "", apperr.Conflict("you cannot delete your own account")
	}
	current, err := s.users.Get(ctx, id)
	if err != nil {
		return "", err
	}
	if auth.IsStaffRole(current.Role) && !actor.IsSuperAdmin() {
		return "", errOwnerOnly
	}
	if current.Role == auth.RoleSuperAdmin && current.IsActive {
		if err := s.keepOneOwner(ctx, id); err != nil {
			return "", err
		}
	}
	deleted, err := s.users.Delete(ctx, id)
	if err != nil {
		return "", err
	}
	if deleted {
		return "user deleted", nil
	}
	return "this user has orders, so the account was deactivated instead of deleted", nil
}

// errOwnerOnly: a regular admin tried to create, change or remove a staff account.
var errOwnerOnly = apperr.Forbidden("only a super admin can manage staff accounts (admins and super admins)")

func (s *AdminUserService) keepOneOwner(ctx context.Context, id int64) error {
	others, err := s.users.ActiveSuperAdminsExcept(ctx, id)
	if err != nil {
		return err
	}
	if others == 0 {
		return apperr.Conflict("this is the last active super admin; make another user super admin first")
	}
	return nil
}
