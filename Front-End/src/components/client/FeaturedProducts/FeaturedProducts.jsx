import { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { AuthContext } from "../../../context/AuthContext";
import { fetchFeaturedProducts } from "../../../api/catalog";
import { useCatalog } from "../../../hooks/useCatalog";
import { useLang } from "../../../hooks/useLang";
import { useShop } from "../../../hooks/useShop";
import { finalPrice, formatMoney } from "../../../utils/format";
import styles from "./FeaturedProducts.module.css";

const SHOWN = 8;
const NEW_DAYS = 30; // same "new" window as the backend's featured score

// Home page banner: a slider of featured products (on sale or new), in the
// backend's "featured" order: real discount in % (own discount or live offer)
// plus up to 30 points for newness. Arrows, swipe, the keyboard's arrow keys
// and the dots move between slides. With no products yet, `fallback` (the
// store's normal banner) is shown instead.
function FeaturedProducts({ fallback = null }) {
  const { products } = useCatalog();
  const { dark } = useContext(AuthContext);
  const { tr, isAr } = useLang();
  const { addToCart } = useShop();
  const navigate = useNavigate();
  const track = useRef(null);
  const [featured, setFeatured] = useState(null);
  const [newIds, setNewIds] = useState(() => new Set());
  const [index, setIndex] = useState(0);
  const [adding, setAdding] = useState(null);

  // Asked again when the catalog changes (e.g. an admin edits a product).
  // Which products count as "new" is worked out here, when the list arrives,
  // not while rendering (rendering must not depend on the clock).
  useEffect(() => {
    let current = true;
    fetchFeaturedProducts(SHOWN).then(
      (list) => {
        if (!current) return;
        const since = Date.now() - NEW_DAYS * 864e5;
        setNewIds(
          new Set(
            list
              .filter(
                (p) => p.createdAt && new Date(p.createdAt).getTime() > since,
              )
              .map((p) => p.id),
          ),
        );
        setFeatured(list);
      },
      () => current && setFeatured([]),
    );
    return () => {
      current = false;
    };
  }, [products]);

  if (featured === null) return null;
  if (featured.length === 0) return fallback;

  // Use the full catalog entry when available (colors...) for adding to the cart.
  const items = featured.map((f) => products.find((p) => p.id === f.id) ?? f);
  const count = items.length;

  const goTo = (i) => {
    const el = track.current;
    if (!el) return;
    const next = (i + count) % count; // wraps around at both ends
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };
  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") goTo(index + 1);
    if (e.key === "ArrowLeft") goTo(index - 1);
  };
  const add = async (p) => {
    setAdding(p.id);
    await addToCart(p);
    setAdding(null);
  };

  return (
    <section
      className={styles.slider}
      aria-roledescription="carousel"
      aria-label={tr("Featured products", "منتجات مميزة")}
    >
      {/* The track stays left-to-right so the arrows always mean previous / next;
          each slide's text follows the page language. */}
      <div
        className={styles.track}
        ref={track}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        tabIndex={0}
        dir="ltr"
      >
        {items.map((p, i) => {
          const price = finalPrice(p);
          const percentOff =
            p.price > 0 ? Math.round((1 - price / p.price) * 100) : 0;
          const isNew = newIds.has(p.id);
          const description = isAr
            ? p.arabicDescription || p.description
            : p.description || p.arabicDescription;
          return (
            <article
              key={p.id}
              className={`${styles.slide} ${dark ? styles.dark : ""}`}
              dir={isAr ? "rtl" : "ltr"}
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
            >
              <div className={styles.info}>
                <div className={styles.badges}>
                  <span className={styles.featuredTag}>
                    <i className="fa-solid fa-star" /> {tr("Featured", "مميز")}
                  </span>
                  {percentOff > 0 && (
                    <span className={styles.saleTag}>−{percentOff}%</span>
                  )}
                  {isNew && (
                    <span className={styles.newTag}>{tr("New", "جديد")}</span>
                  )}
                </div>
                <h2>{isAr ? p.nameAr || p.name : p.name}</h2>
                {description && <p>{description}</p>}
                <div className={styles.price}>
                  <strong>{formatMoney(price)}</strong>
                  {price < p.price && <s>{formatMoney(p.price)}</s>}
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => navigate(`/client/ProductDetails/${p.id}`)}
                  >
                    {tr("View product", "عرض المنتج")}
                    <i
                      className={`fa-solid ${isAr ? "fa-arrow-left" : "fa-arrow-right-long"}`}
                    />
                  </button>
                  <button
                    type="button"
                    className={styles.secondary}
                    disabled={adding === p.id}
                    onClick={() => add(p)}
                  >
                    <i
                      className={`fa-solid ${adding === p.id ? "fa-spinner fa-spin" : "fa-cart-shopping"}`}
                    />
                    {tr("Add to cart", "أضف إلى السلة")}
                  </button>
                </div>
              </div>
              <div
                className={styles.image}
                onClick={() => navigate(`/client/ProductDetails/${p.id}`)}
              >
                {p.image ? (
                  <img
                    src={p.image}
                    alt=""
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                ) : (
                  <i className="fa-solid fa-box-open" />
                )}
              </div>
            </article>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            className={`${styles.arrow} ${styles.prev}`}
            aria-label={tr("Previous", "السابق")}
            onClick={() => goTo(index - 1)}
          >
            <i className="fa-solid fa-chevron-left" />
          </button>
          <button
            type="button"
            className={`${styles.arrow} ${styles.next}`}
            aria-label={tr("Next", "التالي")}
            onClick={() => goTo(index + 1)}
          >
            <i className="fa-solid fa-chevron-right" />
          </button>
          <div className={styles.dots}>
            {items.map((p, i) => (
              <button
                type="button"
                key={p.id}
                className={i === index ? styles.dotActive : styles.dot}
                aria-label={tr(`Slide ${i + 1}`, `الشريحة ${i + 1}`)}
                aria-current={i === index}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default FeaturedProducts;
