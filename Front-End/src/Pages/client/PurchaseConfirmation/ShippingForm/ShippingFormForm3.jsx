import { useContext } from "react";

import {
  subFormClass,
  DeliveryOptionContainerClass,
  optionClass,
  DeliveryTimeContainerClass,
  DeliveryOptionsContainerClass,
  activeOptionClass,
  ContinueBtnClass,
  darkSubFormClass,
  errorMsgClass,
} from "./ShippingForm.module.css";
import { AuthContext } from "../../../../context/AuthContext";
import FormHeader from "../FormHeader";
import DeliveryDatesForm from "./DeliveryDatesForm";
import truck from "../../../../assets/images/Icon/truck.png";
import dollar from "../../../../assets/images/Icon/dollar.png";
import lock from "../../../../assets/images/Icon/lock.png";
import Icon from "../../../../components/client/Icon/Icon";
import { submitOrderValidation } from "../../../../utils/helpers";
import { DELIVERY_OPTIONS } from "../../../../constants/deliveryOptions";

// Field indexes: 6 delivery option, 7 payment, 8 / 9 first / last delivery day.
const OPTION = 6;
const PAYMENT = 7;
const FROM = 8;
const TO = 9;

const OPTIONS = [
  { key: "standard", icon: truck },
  { key: "cash_on_delivery", icon: dollar },
];

const clean = { flag: false, errorMsg: "", arbErrorMsg: "" };

// Delivery option: Standard Delivery, or Cash On Delivery with a range of days.
function ShippingFormForm3({ setSelectedStage }) {
  const { lang, orderStages, orderFormFields, setorderFormFields } = useContext(AuthContext);
  const isAr = lang === "arb";
  const option = orderFormFields[OPTION].data;

  // Picking standard clears any dates chosen for cash on delivery.
  const choose = (key) =>
    setorderFormFields((prev) =>
      prev.map((f, i) =>
        i === OPTION ? { ...f, ...clean, data: key } : key === "standard" && (i === FROM || i === TO) ? { ...f, ...clean, data: "" } : f,
      ),
    );

  return (
    <div className={`${subFormClass} ${darkSubFormClass}`}>
      <FormHeader
        icon={truck}
        title={"Delivery Option"}
        subTtile={"Choose How You Want To Receive Your Order"}
        arbTitle={"خيار التوصيل"}
        arbSubTtile={"اختر الطريقة التي ترغب في استلام طلبك بها"}
      />

      <div className={DeliveryOptionsContainerClass}>
        {OPTIONS.map(({ key, icon }) => {
          const o = DELIVERY_OPTIONS[key];
          return (
            <div
              key={key}
              role="radio"
              aria-checked={option === key}
              tabIndex={0}
              className={`${option === key ? activeOptionClass : ""} ${DeliveryOptionContainerClass}`}
              onClick={() => choose(key)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), choose(key))}
            >
              <div className={optionClass}>
                <Icon iconSrc={icon} />
                <div className={DeliveryTimeContainerClass}>
                  <div>{isAr ? o.ar : o.en}</div>
                  <div>{isAr ? o.subAr : o.subEn}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <span className={errorMsgClass}>{isAr ? orderFormFields[OPTION].arbErrorMsg : orderFormFields[OPTION].errorMsg}</span>

      {option === "cash_on_delivery" && <DeliveryDatesForm />}

      <div
        className={ContinueBtnClass}
        onClick={() => {
          // Run the full validation but only block on the shipping fields (everything but the payment).
          submitOrderValidation(orderFormFields, (updated) => {
            const shipping = updated.map((f, i) => (i === PAYMENT ? { ...f, ...clean } : f));
            setorderFormFields(shipping);
            if (!shipping.some((f) => f.flag)) setSelectedStage(orderStages[1]);
          });
        }}
      >
        <Icon iconSrc={lock} />
        <div>{isAr ? "متابعة عملية الدفع" : "Continue To Payment"}</div>
        <div>
          <i className="fa-solid fa-arrow-right"></i>
        </div>
      </div>
    </div>
  );
}

export default ShippingFormForm3;
