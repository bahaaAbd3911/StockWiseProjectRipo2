package validators

import (
	"testing"
	"time"

	"ecommerce-backend/internal/models"
)

func TestValidateDelivery(t *testing.T) {
	ordered := time.Date(2026, 12, 12, 0, 0, 0, 0, time.UTC) // order placed on 12 Dec

	cases := []struct {
		name, option, from, to string
		wantField              string // "" = valid
	}{
		{"standard needs no dates", "standard", "", "", ""},
		{"empty option means standard", "", "", "", ""},
		{"standard ignores dates", "standard", "2026-12-01", "2026-12-02", ""},
		{"unknown option", "drone", "", "", "delivery_option"},
		{"cod exactly four days later", "cash_on_delivery", "2026-12-16", "2026-12-18", ""},
		{"cod one day range", "cash_on_delivery", "2026-12-20", "2026-12-20", ""},
		{"cod three days later is too soon", "cash_on_delivery", "2026-12-15", "2026-12-18", "delivery_date_from"},
		{"cod in the past", "cash_on_delivery", "2026-12-01", "2026-12-18", "delivery_date_from"},
		{"cod missing from", "cash_on_delivery", "", "2026-12-18", "delivery_date_from"},
		{"cod missing to", "cash_on_delivery", "2026-12-18", "", "delivery_date_to"},
		{"cod bad date", "cash_on_delivery", "18/12/2026", "2026-12-20", "delivery_date_from"},
		{"cod end before start", "cash_on_delivery", "2026-12-20", "2026-12-18", "delivery_date_to"},
		{"cod too far ahead", "cash_on_delivery", "2026-12-20", "2027-06-01", "delivery_date_to"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := ValidateDelivery(tc.option, tc.from, tc.to, ordered)
			f := fields(t, err)
			if tc.wantField == "" {
				if len(f) != 0 {
					t.Fatalf("unexpected errors %v", f)
				}
				return
			}
			if f[tc.wantField] == "" {
				t.Fatalf("want an error on %s, got %v (choice %+v)", tc.wantField, f, got)
			}
		})
	}
}

func TestValidateDeliveryResult(t *testing.T) {
	ordered := time.Date(2026, 12, 12, 0, 0, 0, 0, time.UTC)

	std, err := ValidateDelivery("", "2026-12-20", "2026-12-21", ordered)
	if err != nil || std.Option != models.DeliveryStandard || std.From != nil || std.To != nil {
		t.Fatalf("standard: got %+v, %v; want standard with no dates", std, err)
	}

	cod, err := ValidateDelivery(" Cash_On_Delivery ", " 2026-12-16 ", "2026-12-19", ordered)
	if err != nil || cod.Option != models.DeliveryCashOnDelivery ||
		cod.From == nil || *cod.From != "2026-12-16" || cod.To == nil || *cod.To != "2026-12-19" {
		t.Fatalf("cod: got %+v, %v", cod, err)
	}
}
