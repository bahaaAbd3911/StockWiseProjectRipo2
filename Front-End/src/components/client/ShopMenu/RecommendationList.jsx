import { useContext } from "react";
import { Link } from "react-router";

import styles from "./ShopMenu.module.css";
import { AuthContext } from "../../../context/AuthContext";
import { useCatalog } from "../../../hooks/useCatalog";
import { useLang } from "../../../hooks/useLang";
import { useShop } from "../../../hooks/useShop";
import { finalPrice, formatMoney } from "../../../utils/format";
import { recommendProducts } from "../../../utils/recommendations";

// Products picked from the shopper's orders, favorites and cart; the best
// rated ones when there is nothing to go on yet (signed out, new customer).
function RecommendationList({ onChoose }) {
  const { isSign } = useContext(AuthContext);
  const { products, status } = useCatalog();
  const { orders, favorites, cart } = useShop();
  const { tr, isAr } = useLang();

  if (status === "loading") return <p className={styles.note}>{tr("Loading…", "جارٍ التحميل…")}</p>;

  const { items, personal } = recommendProducts({ products, orders, favorites, cart });
  if (items.length === 0)
    return <p className={styles.note}>{tr("No recommendations yet.", "لا توجد توصيات بعد.")}</p>;

  const reason = personal
    ? tr("Based on your orders, favorites and cart", "بناءً على طلباتك ومفضلتك وسلتك")
    : isSign
      ? tr("Top rated. Buy or favorite products to get your own picks.", "الأعلى تقييمًا. اشترِ أو أضف منتجات للمفضلة لتحصل على توصيات تناسبك.")
      : tr("Top rated. Sign in to get your own picks.", "الأعلى تقييمًا. سجّل الدخول لتحصل على توصيات تناسبك.");

  return (
    <>
      <p className={styles.note}>{reason}</p>
      <ul className={styles.list}>
        {items.map((product) => {
          const price = finalPrice(product);
          return (
            <li key={product.id}>
              <Link
                className={styles.item}
                to={`/client/ProductDetails/${product.id}`}
                onClick={() => {
                  onChoose();
                  window.scrollTo({ top: 0 });
                }}
              >
                <img className={styles.thumb} src={product.image || undefined} alt="" loading="lazy" />
                <span className={styles.product}>
                  <span className={styles.productName}>{isAr ? product.nameAr : product.name}</span>
                  <span className={styles.productCategory}>{isAr ? product.categoryAr : product.category}</span>
                </span>
                <span className={styles.price}>
                  {formatMoney(price)}
                  {price < product.price && <s>{formatMoney(product.price)}</s>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default RecommendationList;
