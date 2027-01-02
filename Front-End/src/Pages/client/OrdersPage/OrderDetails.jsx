import { useState } from "react";

import ConfirmDialog from "../../../components/admin/ui/ConfirmDialog";
import { useShop } from "../../../hooks/useShop";
import { useLang } from "../../../hooks/useLang";
import { PAYMENT_METHODS } from "../../../constants/paymentMethods";
import { formatDeliveryRange } from "../../../constants/deliveryOptions";
import { formatDate, formatMoney, pickLabel } from "../../../utils/format";
import styles from "./ClientOrdersPage.module.css";

// Expanded part of an order card: items, delivery info, and cancel (pending only).
export default function OrderDetails({ order }) {
  const { tr, isAr } = useLang();
  const { cancelOrder } = useShop();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className={styles.orderDetailsClass}>
      {order.items.map((item) => (
        <div className={styles.orderItemRowClass} key={item.id}>
          <img src={item.image} alt="" />
          <div>
            <strong>{isAr ? item.nameAr : item.name}</strong>
            <small>
              {item.quantity} × {formatMoney(item.unitPrice)}
              {item.color && ` · ${item.color}`}
            </small>
          </div>
          <strong>{formatMoney(item.unitPrice * item.quantity)}</strong>
        </div>
      ))}

      {(order.discount > 0 || order.shipping > 0) && (
        <div className={styles.orderMetaClass}>
          <span>
            {tr("Subtotal", "المجموع الفرعي")}: {formatMoney(order.subtotal)}
          </span>
          {order.discount > 0 && (
            <span>
              {tr("Coupon", "القسيمة")}
              {order.couponCode ? ` ${order.couponCode}` : ""}: −{formatMoney(order.discount)}
            </span>
          )}
          <span>
            <i className="fa-solid fa-truck"></i> {tr("Shipping", "الشحن")}:{" "}
            {order.shipping > 0 ? formatMoney(order.shipping) : tr("Free", "مجاني")}
          </span>
        </div>
      )}

      <div className={styles.orderMetaClass}>
        <span>
          <i className="fa-solid fa-location-dot"></i> {order.recipientName} — {order.address}
        </span>
        <span>
          <i className="fa-solid fa-wallet"></i> {pickLabel(PAYMENT_METHODS[order.paymentMethod], isAr)}
        </span>
        {order.deliveryOption === "cash_on_delivery" && order.deliveryFrom && (
          <span>
            <i className="fa-solid fa-calendar-days"></i> {tr("Delivery", "التوصيل")}:{" "}
            {formatDeliveryRange(order.deliveryFrom, order.deliveryTo, isAr)}
          </span>
        )}
        <span>
          <i className="fa-solid fa-clock"></i> {formatDate(order.createdAt, isAr, true)}
        </span>
      </div>

      <a className={styles.invoiceLinkClass} href={`/invoice/${order.id}`} target="_blank" rel="noopener">
        <i className="fa-solid fa-file-invoice"></i> {tr("Invoice", "الفاتورة")}
      </a>

      {order.status === "pending" && (
        <button type="button" className={styles.cancelOrderBtnClass} onClick={() => setConfirming(true)}>
          <i className="fa-solid fa-ban"></i> {tr("Cancel Order", "إلغاء الطلب")}
        </button>
      )}
      {confirming && (
        <ConfirmDialog
          title={tr(`Cancel order #${order.id}?`, `إلغاء الطلب رقم ${order.id}؟`)}
          message={tr("This cannot be undone. You would have to order again.", "لا يمكن التراجع عن ذلك، وستحتاج إلى الطلب من جديد.")}
          cancelLabel={tr("Keep order", "الاحتفاظ بالطلب")}
          confirmLabel={tr("Cancel order", "إلغاء الطلب")}
          icon="fa-solid fa-ban"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            cancelOrder(order.id);
          }}
        />
      )}
    </div>
  );
}
