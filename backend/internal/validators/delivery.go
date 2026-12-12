package validators

import (
	"strings"
	"time"

	"ecommerce-backend/internal/models"
)

const dateLayout = "2006-01-02"

// ValidateDelivery checks the delivery option chosen at checkout (or a range
// an admin sets later). orderDay is the day the order was placed, in store
// time; only its year, month and day are used.
//
//   - "" or standard: no dates (any dates sent are ignored)
//   - cash_on_delivery: from and to (YYYY-MM-DD) are required; from is at
//     least MinDeliveryLeadDays after orderDay, to is not before from and at
//     most MaxDeliveryAheadDays after orderDay
func ValidateDelivery(option, from, to string, orderDay time.Time) (models.DeliveryChoice, error) {
	option = strings.ToLower(strings.TrimSpace(option))
	if option == "" {
		option = models.DeliveryStandard
	}
	if !models.IsDeliveryOption(option) {
		return models.DeliveryChoice{}, FieldError("delivery_option", "must be standard or cash_on_delivery")
	}
	if option == models.DeliveryStandard {
		return models.DeliveryChoice{Option: option}, nil
	}
	from, to = strings.TrimSpace(from), strings.TrimSpace(to)
	if err := CheckDeliveryDates(from, to, orderDay); err != nil {
		return models.DeliveryChoice{}, err
	}
	return models.DeliveryChoice{Option: option, From: &from, To: &to}, nil
}

// CheckDeliveryDates checks a cash on delivery date range against the day
// the order was placed (see ValidateDelivery).
func CheckDeliveryDates(from, to string, orderDay time.Time) error {
	day := time.Date(orderDay.Year(), orderDay.Month(), orderDay.Day(), 0, 0, 0, 0, time.UTC)
	earliest := day.AddDate(0, 0, models.MinDeliveryLeadDays)
	latest := day.AddDate(0, 0, models.MaxDeliveryAheadDays)

	c := New()
	start, startErr := time.Parse(dateLayout, from)
	end, endErr := time.Parse(dateLayout, to)
	switch {
	case from == "":
		c.Add(false, "delivery_date_from", "is required for cash on delivery")
	case startErr != nil:
		c.Add(false, "delivery_date_from", "must be a date (YYYY-MM-DD)")
	case start.Before(earliest):
		c.Add(false, "delivery_date_from", "must be on or after "+earliest.Format(dateLayout)+
			" (at least "+itoa(models.MinDeliveryLeadDays)+" days after the order date)")
	}
	switch {
	case to == "":
		c.Add(false, "delivery_date_to", "is required for cash on delivery")
	case endErr != nil:
		c.Add(false, "delivery_date_to", "must be a date (YYYY-MM-DD)")
	case startErr == nil && end.Before(start):
		c.Add(false, "delivery_date_to", "cannot be before the start date")
	case end.After(latest):
		c.Add(false, "delivery_date_to", "must be on or before "+latest.Format(dateLayout)+
			" (at most "+itoa(models.MaxDeliveryAheadDays)+" days after the order date)")
	}
	return c.Err()
}
