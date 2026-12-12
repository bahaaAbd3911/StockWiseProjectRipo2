import { useState } from "react";

import { saveOrderDelivery } from "../../../api/admin";
import { useApiAction } from "../../../hooks/useApiAction";
import {
  MIN_DELIVERY_LEAD_DAYS,
  checkDeliveryDates,
  deliveryDateLimits,
  formatDeliveryRange,
} from "../../../constants/deliveryOptions";
import { Button, FormField } from "../ui";
import styles from "./orders.module.css";

// Cash on delivery orders: the range of days the customer asked for, which
// the store can move. Same rule as checkout: it starts at least 4 days after
// the order date. Locked once the order is delivered or cancelled.
export default function OrderDeliveryCard({ order, isAr, tr, onSaved }) {
  const { run, busy } = useApiAction();
  const [from, setFrom] = useState(order.deliveryFrom ?? "");
  const [to, setTo] = useState(order.deliveryTo ?? "");
  const [touched, setTouched] = useState(false);

  if (order.deliveryOption !== "cash_on_delivery") return null;

  const locked = order.status === "delivered" || order.status === "cancelled";
  const orderDate = new Date(order.createdAt);
  const { min, max } = deliveryDateLimits(orderDate);
  const errors = checkDeliveryDates(from, to, orderDate);
  const pick = (pair) => (touched && pair ? (isAr ? pair[1] : pair[0]) : undefined);
  const dirty = from !== (order.deliveryFrom ?? "") || to !== (order.deliveryTo ?? "");
  const valid = !errors.from && !errors.to;

  const save = () => {
    setTouched(true);
    if (!valid) return;
    run(async () => {
      await saveOrderDelivery(order.id, from, to);
      await onSaved?.();
    }, ["Delivery dates saved", "تم حفظ مواعيد التوصيل"]);
  };

  return (
    <section className={styles.section}>
      <h3>
        <i className="fa-solid fa-calendar-days" /> {tr("Delivery dates", "مواعيد التوصيل")}
      </h3>
      <p className={styles.deliveryCurrent}>
        {tr("Customer asked for", "طلب العميل")}:{" "}
        <strong>{formatDeliveryRange(order.deliveryFrom, order.deliveryTo, isAr) || "—"}</strong>
      </p>
      {locked ? (
        <p className={styles.deliveryHint}>
          {tr(
            "This order is finished, so its delivery dates can no longer be changed.",
            "هذا الطلب منتهٍ، لذا لا يمكن تغيير مواعيد توصيله.",
          )}
        </p>
      ) : (
        <>
          <div className={styles.deliveryFields}>
            <FormField
              type="date"
              name="deliveryFrom"
              label={tr("From", "من تاريخ")}
              value={from}
              min={min}
              max={to || max}
              error={pick(errors.from)}
              onChange={(e) => setFrom(e.target.value)}
            />
            <FormField
              type="date"
              name="deliveryTo"
              label={tr("To", "إلى تاريخ")}
              value={to}
              min={from || min}
              max={max}
              error={pick(errors.to)}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <p className={styles.deliveryHint}>
            {tr(
              `The first day must be at least ${MIN_DELIVERY_LEAD_DAYS} days after the order date (${min} or later).`,
              `يجب أن يكون أول يوم بعد ${MIN_DELIVERY_LEAD_DAYS} أيام على الأقل من تاريخ الطلب (${min} أو بعده).`,
            )}
          </p>
          <div className={styles.noteActions}>
            <Button icon="fa-solid fa-floppy-disk" disabled={!dirty || busy} onClick={save}>
              {tr("Save dates", "حفظ المواعيد")}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
