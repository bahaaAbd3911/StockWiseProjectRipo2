// Delivery options at checkout. Keys match the backend's delivery_option values.
// Cash on delivery lets the customer pick a range of days to receive the order.
export const DELIVERY_OPTIONS = {
  standard: {
    en: "Standard Delivery",
    ar: "التوصيل العادي",
    subEn: "2-4 Business Days",
    subAr: "يستغرق التوصيل من يومين الى اربع أيام",
    icon: "fa-solid fa-truck",
  },
  cash_on_delivery: {
    en: "Cash On Delivery",
    ar: "الدفع عند الاستلام",
    subEn: "Choose the days you want to receive it",
    subAr: "اختر الأيام التي تريد استلام طلبك فيها",
    icon: "fa-solid fa-money-bill-wave",
  },
};

// Same limits as the backend (models.MinDeliveryLeadDays / MaxDeliveryAheadDays):
// the range starts at least 4 days after the order date, ends at most 90 days after it.
export const MIN_DELIVERY_LEAD_DAYS = 4;
export const MAX_DELIVERY_AHEAD_DAYS = 90;

// YYYY-MM-DD of `date` + `days`, in the browser's local time (what a date input uses).
export const addDays = (date, days) => {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0); // midday, so daylight-saving changes never shift the day
  d.setDate(d.getDate() + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// The dates a range may use for an order placed on `orderDate` (default: today).
export const deliveryDateLimits = (orderDate = new Date()) => ({
  min: addDays(orderDate, MIN_DELIVERY_LEAD_DAYS),
  max: addDays(orderDate, MAX_DELIVERY_AHEAD_DAYS),
});

// Checks a range; returns { from, to } error pairs [en, ar] (null = fine).
// YYYY-MM-DD strings compare correctly as text.
export function checkDeliveryDates(from, to, orderDate = new Date()) {
  const { min, max } = deliveryDateLimits(orderDate);
  const errors = { from: null, to: null };
  if (!from) errors.from = ["Please choose the first delivery day", "يرجى اختيار أول يوم للتوصيل"];
  else if (from < min)
    errors.from = [
      `The first day must be on or after ${min} (at least ${MIN_DELIVERY_LEAD_DAYS} days after the order)`,
      `يجب أن يكون أول يوم في ${min} أو بعده (بعد ${MIN_DELIVERY_LEAD_DAYS} أيام على الأقل من الطلب)`,
    ];
  if (!to) errors.to = ["Please choose the last delivery day", "يرجى اختيار آخر يوم للتوصيل"];
  else if (from && to < from)
    errors.to = ["The last day cannot be before the first day", "لا يمكن أن يكون آخر يوم قبل أول يوم"];
  else if (to > max)
    errors.to = [
      `The last day must be on or before ${max}`,
      `يجب أن يكون آخر يوم في ${max} أو قبله`,
    ];
  return errors;
}

// "12 Dec 2026 – 15 Dec 2026" for an order's range ("" when it has none).
export const formatDeliveryRange = (from, to, isAr) => {
  if (!from || !to) return "";
  const fmt = (d) =>
    new Date(`${d}T12:00:00`).toLocaleDateString(isAr ? "ar-JO" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  return from === to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`;
};
