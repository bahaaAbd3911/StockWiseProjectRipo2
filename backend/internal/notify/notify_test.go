package notify

import (
	"strconv"
	"strings"
	"testing"
	"time"

	"ecommerce-backend/internal/models"

	"github.com/shopspring/decimal"
)

func TestBackoffGrowsAndIsCapped(t *testing.T) {
	want := []time.Duration{time.Minute, 2 * time.Minute, 4 * time.Minute, 8 * time.Minute}
	for i, w := range want {
		if got := Backoff(i + 1); got != w {
			t.Errorf("attempt %d: got %s, want %s", i+1, got, w)
		}
	}
	if Backoff(50) != 6*time.Hour {
		t.Fatalf("backoff must stop at 6h, got %s", Backoff(50))
	}
}

func TestOrderEmails(t *testing.T) {
	tpl := Templates{Store: "Shop", FrontendURL: "https://shop.example.com/", Currency: "JOD"}
	to := Recipient{Email: "a@example.com", FirstName: "Alia"}
	color := "Black"
	o := models.Order{
		ID: 42, Status: models.OrderPending, PaymentMethod: models.PaymentPayLater,
		TotalAmount: decimal.RequireFromString("99.5"), City: "Amman", Area: "Abdoun", Street: "Main St",
		Items: []models.OrderItem{{ProductName: "Laptop", Quantity: 1, Subtotal: decimal.RequireFromString("99.5"), SelectedColor: &color}},
	}
	m := tpl.OrderPlaced(to, o)
	for _, want := range []string{"#42", "Laptop (Black)", "99.50 JOD", "pay later", "https://shop.example.com/orders/42", "مرحباً Alia"} {
		if !strings.Contains(m.Subject+m.Text, want) {
			t.Errorf("order email should contain %q:\n%s\n%s", want, m.Subject, m.Text)
		}
	}

	o.Status = models.OrderPending
	if _, ok := tpl.OrderStatus(to, o); ok {
		t.Fatal("no email for 'pending' (the order-received email covers it)")
	}
	o.Status = models.OrderCancelled
	m, ok := tpl.OrderStatus(to, o)
	if !ok || !strings.Contains(m.Text, "cancelled") || !strings.Contains(m.Text, "balance has been removed") {
		t.Fatalf("cancelled pay-later order should mention the balance: %s", m.Text)
	}
}

func TestNewOrderAlert(t *testing.T) {
	tpl := Templates{Store: "Shop", FrontendURL: "https://shop.example.com/", Currency: "JOD"}
	building, note, from, until := "12", "Ring twice", "2026-12-24", "2026-12-26"
	o := models.Order{
		ID: 42, PaymentMethod: models.PaymentCashOnDelivery, RecipientName: "Sara Ahmad", Phone: "0791234567",
		TotalAmount: decimal.RequireFromString("99.5"), City: "Amman", Area: "Abdoun", Street: "Main St",
		BuildingNumber: &building, AdditionalInstructions: &note, DeliveryDateFrom: &from, DeliveryDateTo: &until,
		Items:   []models.OrderItem{{ProductName: "Laptop", Quantity: 1, Subtotal: decimal.RequireFromString("60")}},
		Bundles: []models.OrderBundle{{BundleName: "Coffee Kit", Quantity: 1, Subtotal: decimal.RequireFromString("39.5")}},
	}
	m := tpl.NewOrderAlert(Recipient{Email: "owner@example.com", FirstName: "Omar"}, o)
	if m.To != "owner@example.com" {
		t.Fatalf("sent to %q", m.To)
	}
	for _, want := range []string{"New order #42", "طلب جديد رقم 42", "Hello Omar", "Sara Ahmad", "0791234567", "Laptop", "Coffee Kit",
		"99.50 JOD", "cash on delivery", "Main St", "building 12", "Ring twice", "2026-12-24", "2026-12-26", "https://shop.example.com/admin/orders"} {
		if !strings.Contains(m.Subject+m.Text, want) {
			t.Errorf("alert should contain %q:\n%s\n%s", want, m.Subject, m.Text)
		}
	}

	// Optional details that are missing leave no empty lines or labels behind.
	o.BuildingNumber, o.AdditionalInstructions, o.DeliveryDateFrom, o.DeliveryDateTo = nil, nil, nil, nil
	if m = tpl.NewOrderAlert(Recipient{}, o); strings.Contains(m.Text, "building") || strings.Contains(m.Text, "Instructions") || strings.Contains(m.Text, "Delivery days") {
		t.Errorf("missing details should be left out:\n%s", m.Text)
	}
}

func TestAddQuery(t *testing.T) {
	got, err := AddQuery("https://shop.example.com/verify-email?lang=ar", "token", "a+b/c")
	if err != nil || got != "https://shop.example.com/verify-email?lang=ar&token=a%2Bb%2Fc" {
		t.Fatalf("got %q, %v", got, err)
	}
}

func TestMaxAttemptsConstantsAgree(t *testing.T) {
	if maxAttemptsSQL != strconv.Itoa(maxAttempts) {
		t.Fatalf("maxAttemptsSQL (%s) must equal maxAttempts (%d)", maxAttemptsSQL, maxAttempts)
	}
}
