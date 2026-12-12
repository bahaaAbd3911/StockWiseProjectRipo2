import { useState } from "react";

import { IconButton, SelectInput, inputClass } from "../../../components/admin/ui";
import { useLang } from "../../../hooks/useLang";
import { formatMoney } from "../../../utils/format";
import styles from "./Sales.module.css";

const MAX_ITEMS = 20; // the API's limit for one bundle
const SHOWN_RESULTS = 8;

// Search the store's products, click one to put it in the bundle, then set
// its quantity / color or remove it in the "In this bundle" box.
// items: [{ productId, quantity, color }]
export default function BundleItemsPicker({ products, items, onChange, error }) {
  const { tr, isAr } = useLang();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const nameOf = (p) => (isAr ? p.nameAr || p.name : p.name);
  const byId = (id) => products.find((p) => p.id === Number(id));
  const isAdded = (id) => items.some((it) => Number(it.productId) === id);

  const matches = products.filter(
    (p) =>
      !query ||
      p.name.toLowerCase().includes(query) ||
      (p.nameAr ?? "").includes(q.trim()) ||
      String(p.id) === query,
  );
  const shown = matches.slice(0, SHOWN_RESULTS);

  // Clicking a product already in the bundle adds one more of it.
  const add = (p) => {
    if (isAdded(p.id)) {
      onChange(items.map((it) => (Number(it.productId) === p.id ? { ...it, quantity: Math.min(100, Number(it.quantity) + 1) } : it)));
    } else if (items.length < MAX_ITEMS) {
      onChange([...items, { productId: p.id, quantity: 1, color: "" }]);
    }
  };
  const setItem = (index, key, value) => onChange(items.map((it, i) => (i === index ? { ...it, [key]: value } : it)));
  const remove = (index) => onChange(items.filter((_, i) => i !== index));

  return (
    <div className={styles.bundlePicker}>
      {/* ---- search ---- */}
      <div className={styles.bundleSearch}>
        <div className={styles.searchWrap}>
          <i className="fa-solid fa-magnifying-glass" />
          <input
            className={inputClass}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (shown[0]) add(shown[0]);
              }
            }}
            placeholder={tr("Search products by name or #id", "ابحث عن منتج بالاسم أو الرقم")}
            aria-label={tr("Search products", "ابحث عن منتج")}
          />
        </div>

        <div className={styles.results}>
          {shown.map((p) => {
            const added = isAdded(p.id);
            return (
              <button
                type="button"
                key={p.id}
                className={`${styles.result} ${added ? styles.resultAdded : ""}`}
                onClick={() => add(p)}
                disabled={!added && items.length >= MAX_ITEMS}
                title={added ? tr("In the bundle: click to add one more", "في الباقة: انقر لإضافة واحدة أخرى") : tr("Add to the bundle", "أضف إلى الباقة")}
              >
                {p.image ? <img src={p.image} alt="" /> : <span className={styles.noImg}><i className="fa-regular fa-image" /></span>}
                <span className={styles.resultText}>
                  <strong>{nameOf(p)}</strong>
                  <small className={styles.muted}>
                    {formatMoney(p.finalPrice)} · {tr(`${p.count} in stock`, `${p.count} متوفر`)}
                  </small>
                </span>
                <i className={added ? "fa-solid fa-circle-check" : "fa-solid fa-circle-plus"} />
              </button>
            );
          })}
          {matches.length === 0 && <small className={styles.muted}>{tr("No products found", "لا توجد منتجات")}</small>}
          {matches.length > SHOWN_RESULTS && (
            <small className={styles.muted}>
              {tr(`${matches.length - SHOWN_RESULTS} more: type to narrow the search`, `${matches.length - SHOWN_RESULTS} أخرى: اكتب لتضييق البحث`)}
            </small>
          )}
        </div>
      </div>

      {/* ---- chosen products ---- */}
      <div className={`${styles.chosen} ${error ? styles.chosenError : ""}`}>
        <div className={styles.chosenHead}>
          <strong>{tr("In this bundle", "في هذه الباقة")}</strong>
          <small className={styles.muted}>{tr(`${items.length} of ${MAX_ITEMS}`, `${items.length} من ${MAX_ITEMS}`)}</small>
        </div>

        {items.length === 0 ? (
          <p className={styles.chosenEmpty}>
            <i className="fa-solid fa-box-open" />
            {tr("Search and click products to add them (at least 2).", "ابحث وانقر على المنتجات لإضافتها (منتجان على الأقل).")}
          </p>
        ) : (
          items.map((it, index) => {
            const p = byId(it.productId);
            const colors = p?.availableColors ?? [];
            return (
              <div className={styles.chosenRow} key={`${it.productId}-${index}`}>
                {p?.image ? <img src={p.image} alt="" /> : <span className={styles.noImg}><i className="fa-regular fa-image" /></span>}
                <span className={styles.resultText}>
                  <strong>{p ? nameOf(p) : tr(`Product #${it.productId}`, `منتج #${it.productId}`)}</strong>
                  {p && <small className={styles.muted}>{formatMoney(p.finalPrice)}</small>}
                </span>
                {colors.length > 0 ? (
                  <SelectInput
                    value={it.color}
                    onChange={(v) => setItem(index, "color", v)}
                    options={[
                      { value: "", label: tr("Any color", "أي لون") },
                      ...colors.map((c) => ({ value: c.name, label: isAr ? c.nameAr || c.name : c.name })),
                    ]}
                    aria-label={tr("Color", "اللون")}
                  />
                ) : (
                  <span />
                )}
                <input
                  type="number"
                  min="1"
                  max="100"
                  className={`${inputClass} ${styles.qty}`}
                  value={it.quantity}
                  onChange={(e) => setItem(index, "quantity", e.target.value)}
                  aria-label={tr("Quantity", "الكمية")}
                />
                <IconButton icon="fa-solid fa-trash" danger label={tr("Remove", "إزالة")} onClick={() => remove(index)} />
              </div>
            );
          })
        )}
        {error && <small className={styles.errorText}>{error}</small>}
      </div>
    </div>
  );
}
