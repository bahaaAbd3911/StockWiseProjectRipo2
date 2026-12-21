package services

import (
	"context"
	"log/slog"
	"strings"
	"time"

	"ecommerce-backend/internal/apperr"
	"ecommerce-backend/internal/models"
	"ecommerce-backend/internal/notify"
	"ecommerce-backend/internal/repository"
	"ecommerce-backend/internal/tenant"
	"ecommerce-backend/internal/validators"
)

// OrderService places orders and moves them through their life cycle. The
// customer gets an email when the order is received and on every status
// change, and the store owner gets one for every new order (all queued in
// email_outbox, so a mail problem never fails an order).
type OrderService struct {
	orders *repository.OrderRepository
	users  *repository.UserRepository
	outbox *notify.Outbox
	tpl    *notify.Branding // each store's name, links and currency
	// defaultLoc (STORE_TIMEZONE) decides which day an order was placed on,
	// for stores without a time zone of their own.
	defaultLoc *time.Location
	now        func() time.Time
}

func NewOrderService(orders *repository.OrderRepository, users *repository.UserRepository,
	outbox *notify.Outbox, tpl *notify.Branding, defaultLoc *time.Location) *OrderService {
	if defaultLoc == nil {
		defaultLoc = time.UTC
	}
	return &OrderService{orders: orders, users: users, outbox: outbox, tpl: tpl, defaultLoc: defaultLoc, now: time.Now}
}

// location is the store's own time zone, else the server's default.
func (s *OrderService) location(ctx context.Context) *time.Location {
	if st, ok := tenant.FromContext(ctx); ok && st.Timezone != "" {
		if loc, err := time.LoadLocation(st.Timezone); err == nil {
			return loc
		}
	}
	return s.defaultLoc
}

// Checkout places an order from the cart and returns the created order.
// payment_method: cash_on_delivery (default) or pay_later (charged to the
// customer's debt account, within the credit limit an admin set).
func (s *OrderService) Checkout(ctx context.Context, userID int64, req models.CreateOrderRequest) (models.Order, error) {
	if req.AddressID != nil && *req.AddressID <= 0 {
		return models.Order{}, validators.FieldError("address_id", "must be a positive number")
	}
	method := strings.ToLower(strings.TrimSpace(req.PaymentMethod))
	if method == "" {
		method = models.PaymentCashOnDelivery
	}
	if !models.IsPaymentMethod(method) {
		return models.Order{}, validators.FieldError("payment_method", "must be cash_on_delivery or pay_later")
	}
	delivery, err := validators.ValidateDelivery(req.DeliveryOption, req.DeliveryDateFrom, req.DeliveryDateTo,
		s.now().In(s.location(ctx)))
	if err != nil {
		return models.Order{}, err
	}
	id, err := s.orders.Checkout(ctx, userID, req.AddressID, method, delivery)
	if err != nil {
		return models.Order{}, err
	}
	order, err := s.orders.GetForUser(ctx, userID, id)
	if err != nil {
		return models.Order{}, err
	}
	if to, ok := s.recipient(ctx, userID); ok {
		s.outbox.EnqueueOrLog(ctx, notify.KindOrderPlaced, s.tpl.For(ctx).OrderPlaced(to, order))
	}
	s.alertOwners(ctx, order)
	return order, nil
}

// alertOwners emails every active store owner about a new order. The order is
// already placed, so a problem here is only logged.
func (s *OrderService) alertOwners(ctx context.Context, order models.Order) {
	if s.users == nil {
		return
	}
	owners, err := s.users.ActiveOwners(context.WithoutCancel(ctx))
	if err != nil {
		slog.Error("could not look up store owners for the new order alert", "order_id", order.ID, "error", err)
		return
	}
	tpl := s.tpl.For(ctx)
	for _, o := range owners {
		to := notify.Recipient{Email: o.Email, FirstName: o.FirstName}
		s.outbox.EnqueueOrLog(ctx, notify.KindNewOrder, tpl.NewOrderAlert(to, order))
	}
}

func (s *OrderService) ListMine(ctx context.Context, userID int64) ([]models.Order, error) {
	return s.orders.ListForUser(ctx, userID)
}

func (s *OrderService) GetMine(ctx context.Context, userID, orderID int64) (models.Order, error) {
	return s.orders.GetForUser(ctx, userID, orderID)
}

func (s *OrderService) CancelMine(ctx context.Context, userID, orderID int64) (models.Order, error) {
	if err := s.orders.CancelByUser(ctx, userID, orderID); err != nil {
		return models.Order{}, err
	}
	order, err := s.orders.GetForUser(ctx, userID, orderID)
	if err != nil {
		return models.Order{}, err
	}
	s.statusEmail(ctx, order)
	return order, nil
}

// ---------- admin ----------

func (s *OrderService) List(ctx context.Context, f models.OrderFilter) (models.Page[models.Order], error) {
	f.Status = strings.TrimSpace(f.Status)
	if f.Status != "" && !models.IsOrderStatus(f.Status) {
		return models.Page[models.Order]{}, validators.FieldError("status", "is not a valid order status")
	}
	f.PaymentMethod = strings.TrimSpace(f.PaymentMethod)
	if f.PaymentMethod != "" && !models.IsPaymentMethod(f.PaymentMethod) {
		return models.Page[models.Order]{}, validators.FieldError("payment_method", "must be cash_on_delivery or pay_later")
	}
	return s.orders.List(ctx, f)
}

func (s *OrderService) Get(ctx context.Context, orderID int64) (models.Order, error) {
	return s.orders.Get(ctx, orderID)
}

// SetNote saves the order's private admin note (trimmed; "" clears it).
func (s *OrderService) SetNote(ctx context.Context, orderID int64, req models.UpdateOrderNoteRequest) (models.Order, error) {
	note := strings.TrimSpace(req.Note)
	c := validators.New()
	c.MaxLen("note", note, models.MaxOrderNoteLength)
	if err := c.Err(); err != nil {
		return models.Order{}, err
	}
	if err := s.orders.SetAdminNote(ctx, orderID, note); err != nil {
		return models.Order{}, err
	}
	return s.orders.Get(ctx, orderID)
}

// SetDeliveryWindow changes a cash on delivery order's date range. The same
// rule as at checkout applies, counted from the day the order was placed.
func (s *OrderService) SetDeliveryWindow(ctx context.Context, orderID int64, req models.UpdateDeliveryWindowRequest) (models.Order, error) {
	order, err := s.orders.Get(ctx, orderID)
	if err != nil {
		return models.Order{}, err
	}
	from, to := strings.TrimSpace(req.DateFrom), strings.TrimSpace(req.DateTo)
	if order.DeliveryOption == models.DeliveryCashOnDelivery {
		if err := validators.CheckDeliveryDates(from, to, order.CreatedAt.In(s.location(ctx))); err != nil {
			return models.Order{}, err
		}
	}
	if err := s.orders.SetDeliveryWindow(ctx, orderID, from, to); err != nil {
		return models.Order{}, err
	}
	return s.orders.Get(ctx, orderID)
}

// UpdateStatus moves an order forward. paymentCollected is only for delivering
// cash orders: false moves the unpaid amount to the customer's debt.
func (s *OrderService) UpdateStatus(ctx context.Context, adminID, orderID int64, req models.UpdateOrderStatusRequest) (models.Order, error) {
	status := strings.ToLower(strings.TrimSpace(req.Status))
	if !models.IsOrderStatus(status) {
		return models.Order{}, validators.FieldError("status",
			"must be one of: confirmed, processing, shipped, delivered, cancelled")
	}
	if status == models.OrderPending {
		return models.Order{}, apperr.Conflict("an order cannot be moved back to pending")
	}
	if err := s.orders.UpdateStatus(ctx, orderID, status, req.PaymentCollected, adminID); err != nil {
		return models.Order{}, err
	}
	order, err := s.orders.Get(ctx, orderID)
	if err != nil {
		return models.Order{}, err
	}
	s.statusEmail(ctx, order)
	return order, nil
}

func (s *OrderService) statusEmail(ctx context.Context, order models.Order) {
	to, ok := s.recipient(ctx, order.UserID)
	if !ok {
		return
	}
	if msg, ok := s.tpl.For(ctx).OrderStatus(to, order); ok {
		s.outbox.EnqueueOrLog(ctx, notify.KindOrderStatus, msg)
	}
}

// recipient looks up where a customer's emails go. Inactive accounts get none.
func (s *OrderService) recipient(ctx context.Context, userID int64) (notify.Recipient, bool) {
	return lookupRecipient(ctx, s.users, userID)
}

// lookupRecipient is shared by the services that email customers.
func lookupRecipient(ctx context.Context, users *repository.UserRepository, userID int64) (notify.Recipient, bool) {
	if users == nil {
		return notify.Recipient{}, false
	}
	u, err := users.GetByID(context.WithoutCancel(ctx), userID)
	if err != nil || !u.IsActive {
		return notify.Recipient{}, false
	}
	return notify.Recipient{Email: u.Email, FirstName: u.FirstName}, true
}
