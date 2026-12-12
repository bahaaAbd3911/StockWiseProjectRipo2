import { useContext } from "react";

import {
  FormInputContainerClass,
  formInputsContainerClass,
  beforeLastClass,
  errorMsgClass,
  deliveryDatesClass,
  deliveryDatesHintClass,
} from "./ShippingForm.module.css";
import { AuthContext } from "../../../../context/AuthContext";
import { MIN_DELIVERY_LEAD_DAYS, deliveryDateLimits } from "../../../../constants/deliveryOptions";

const FROM = 8;
const TO = 9;

// Cash on delivery: the range of days the customer wants the order delivered.
// The first day is at least 4 days after today (the backend checks it too).
function DeliveryDatesForm() {
  const { lang, orderFormFields, setorderFormFields } = useContext(AuthContext);
  const isAr = lang === "arb";
  const { min, max } = deliveryDateLimits();
  const from = orderFormFields[FROM].data;
  const to = orderFormFields[TO].data;

  const setDate = (index, value) =>
    setorderFormFields((prev) =>
      prev.map((f, i) => (i === index ? { ...f, data: value, flag: false, errorMsg: "", arbErrorMsg: "" } : f)),
    );

  const field = (index, label, value, limits) => (
    <div className={FormInputContainerClass}>
      <div>
        <label htmlFor={`delivery-date-${index}`}>{label}</label>
        <span>*</span>
      </div>
      <div className={beforeLastClass}>
        <span>
          <i className="fa-regular fa-calendar"></i>
        </span>
        <input
          id={`delivery-date-${index}`}
          type="date"
          value={value}
          min={limits.min}
          max={limits.max}
          onChange={(e) => setDate(index, e.target.value)}
        />
      </div>
      <span className={errorMsgClass}>{isAr ? orderFormFields[index].arbErrorMsg : orderFormFields[index].errorMsg}</span>
    </div>
  );

  return (
    <div className={deliveryDatesClass}>
      <p className={deliveryDatesHintClass}>
        <i className="fa-solid fa-circle-info"></i>{" "}
        {isAr
          ? `اختر الفترة التي تريد استلام طلبك خلالها. أقرب موعد هو بعد ${MIN_DELIVERY_LEAD_DAYS} أيام من تاريخ الطلب (${min}).`
          : `Choose the days you want your order delivered. The earliest is ${MIN_DELIVERY_LEAD_DAYS} days after the order date (${min}).`}
      </p>
      <div className={formInputsContainerClass}>
        {field(FROM, isAr ? "من تاريخ" : "From", from, { min, max: to || max })}
        {field(TO, isAr ? "إلى تاريخ" : "To", to, { min: from || min, max })}
      </div>
    </div>
  );
}

export default DeliveryDatesForm;
