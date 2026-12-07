package tests

import (
	"testing"
	"time"
)

// The "featured" order (home page): score = real discount in % (own discount
// or live offer) + newness (30 points on the day added, one less per day).
func TestFeaturedProductsOrder(t *testing.T) {
	requireServer(t)
	admin := newAdmin(t, "featured-admin@example.com")
	cat := "featured-test"
	mk := func(name string, price, discount float64, ageDays int) string {
		id := product(t, admin, J{"name": name, "category": cat, "price": price, "discount_value": discount, "stock": 5})
		if _, err := testDB.Exec(`UPDATE products SET created_at = NOW() - make_interval(days => $2) WHERE id = $1`, id, ageDays); err != nil {
			t.Fatal(err)
		}
		return id
	}
	oldPlain := mk("Old full price", 100, 0, 40)  // 0
	oldSale := mk("Old 25% off", 100, 25, 40)     // 25
	brandNew := mk("New full price", 100, 0, 0)   // 30
	newSale := mk("5 days, 10% off", 100, 10, 5)  // 10 + 25 = 35
	oldOffer := mk("Old, 50% offer", 100, 0, 40)  // 50 through a live offer
	soldOut := mk("New but sold out", 100, 30, 0) // would be first, but out of stock
	if _, err := testDB.Exec(`UPDATE products SET stock = 0 WHERE id = $1`, soldOut); err != nil {
		t.Fatal(err)
	}
	// The tests share one store: remove the offer afterwards so tests that
	// count live offers are not affected.
	offer := must(t, 201, "POST", "/api/admin/offers", admin, J{
		"name": "Half price", "name_ar": "نصف السعر", "discount_type": "percentage", "discount_value": 50,
		"scope": "products", "product_ids": []any{n(oldOffer)},
		"starts_at": time.Now().Add(-time.Hour).Format(time.RFC3339), "ends_at": time.Now().Add(24 * time.Hour).Format(time.RFC3339),
	})
	t.Cleanup(func() { must(t, 200, "DELETE", "/api/admin/offers/"+id(offer), admin, nil) })

	got := []string{}
	for _, p := range arr(obj(must(t, 200, "GET", "/api/products?sort=featured&in_stock=true&category="+cat, "", nil))["items"]) {
		got = append(got, id(p))
	}
	want := []string{oldOffer, newSale, brandNew, oldSale, oldPlain}
	if len(got) != len(want) {
		t.Fatalf("featured (in stock only): got %v, want %v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("featured order: got %v, want %v (offer 50, new sale 35, new 30, old sale 25, old 0)", got, want)
		}
	}

	// Without in_stock the sold-out product is listed too (score 30 + 30 = 60: first).
	all := arr(obj(must(t, 200, "GET", "/api/products?sort=featured&category="+cat, "", nil))["items"])
	if id(all[0]) != soldOut {
		t.Fatalf("in_stock is a filter, not part of the score: first is %v", id(all[0]))
	}
	must(t, 400, "GET", "/api/products?sort=popular", "", nil)
}
