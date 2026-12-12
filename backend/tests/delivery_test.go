package tests

import (
	"testing"
	"time"
)

// day is today + n in the store's default time zone, as YYYY-MM-DD.
// The tests stay a day away from the 4-day limit, so midnight never matters.
func day(n int) string {
	loc, _ := time.LoadLocation("Asia/Amman")
	return time.Now().In(loc).AddDate(0, 0, n).Format("2006-01-02")
}

// Delivery options at checkout, and the cash on delivery date range the
// customer picks and an admin may change (at least 4 days after the order).
func TestOrderDeliveryOptions(t *testing.T) {
	requireServer(t)
	admin := newAdmin(t, "delivery-admin@example.com")
	pid := product(t, admin, J{"name": "Delivery Chair", "category": "delivery", "price": 20, "stock": 20})
	buyer := newCustomer(t, "delivery-buyer@example.com")
	addToCart := func() { must(t, 200, "POST", "/api/cart/items", buyer, J{"product_id": n(pid)}) }

	// No option = standard, without dates.
	addToCart()
	std := obj(must(t, 201, "POST", "/api/orders", buyer, nil))
	if std["delivery_option"] != "standard" || std["delivery_date_from"] != nil || std["delivery_date_to"] != nil {
		t.Fatalf("default delivery: %v %v %v", std["delivery_option"], std["delivery_date_from"], std["delivery_date_to"])
	}

	// Cash on delivery needs a range starting at least 4 days after today.
	addToCart()
	must(t, 400, "POST", "/api/orders", buyer, J{"delivery_option": "cash_on_delivery"})
	must(t, 400, "POST", "/api/orders", buyer, J{"delivery_option": "cash_on_delivery",
		"delivery_date_from": day(2), "delivery_date_to": day(6)})
	must(t, 400, "POST", "/api/orders", buyer, J{"delivery_option": "cash_on_delivery",
		"delivery_date_from": day(8), "delivery_date_to": day(6)})
	must(t, 400, "POST", "/api/orders", buyer, J{"delivery_option": "drone"})
	cod := obj(must(t, 201, "POST", "/api/orders", buyer, J{"delivery_option": "cash_on_delivery",
		"delivery_date_from": day(5), "delivery_date_to": day(7)}))
	if cod["delivery_option"] != "cash_on_delivery" || cod["delivery_date_from"] != day(5) || cod["delivery_date_to"] != day(7) {
		t.Fatalf("cod order: %v %v %v", cod["delivery_option"], cod["delivery_date_from"], cod["delivery_date_to"])
	}
	order := id(cod)

	// Admins may move the range, under the same rule; customers may not.
	moved := obj(must(t, 200, "PUT", "/api/admin/orders/"+order+"/delivery", admin,
		J{"delivery_date_from": day(9), "delivery_date_to": day(12)}))
	if moved["delivery_date_from"] != day(9) || moved["delivery_date_to"] != day(12) {
		t.Fatalf("moved range: %v %v", moved["delivery_date_from"], moved["delivery_date_to"])
	}
	must(t, 400, "PUT", "/api/admin/orders/"+order+"/delivery", admin,
		J{"delivery_date_from": day(1), "delivery_date_to": day(5)})
	must(t, 403, "PUT", "/api/admin/orders/"+order+"/delivery", buyer,
		J{"delivery_date_from": day(9), "delivery_date_to": day(12)})
	must(t, 404, "PUT", "/api/admin/orders/999999/delivery", admin,
		J{"delivery_date_from": day(9), "delivery_date_to": day(12)})
	// Standard orders have no dates to change.
	must(t, 409, "PUT", "/api/admin/orders/"+id(std)+"/delivery", admin,
		J{"delivery_date_from": day(9), "delivery_date_to": day(12)})

	// The customer sees the new range on their order.
	mine := obj(must(t, 200, "GET", "/api/orders/"+order, buyer, nil))
	if mine["delivery_date_from"] != day(9) {
		t.Fatalf("customer view: %v", mine["delivery_date_from"])
	}

	// Once cancelled, the dates are locked.
	must(t, 200, "PUT", "/api/admin/orders/"+order+"/status", admin, J{"status": "cancelled"})
	must(t, 409, "PUT", "/api/admin/orders/"+order+"/delivery", admin,
		J{"delivery_date_from": day(9), "delivery_date_to": day(12)})
}
