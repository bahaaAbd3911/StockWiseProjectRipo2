import { Link } from "react-router";

import styles from "./ShopMenu.module.css";
import CategoryList from "./CategoryList";
import Dropdown from "./Dropdown";
import RecommendationList from "./RecommendationList";
import DisplayToggles from "../../common/UserSettings/DisplayToggles";
import { useCatalog } from "../../../hooks/useCatalog";
import { useLang } from "../../../hooks/useLang";

// The row above the home page video: the Categories and Recommendations
// dropdowns, Offers and Bundles, with the light/dark and language switches at the far end
// (right in English, left in Arabic, like the rest of the page).
function ShopMenu() {
  const { categories } = useCatalog();
  const { tr, dir } = useLang();
  const visible = categories.filter((c) => c.isActive !== false);

  return (
    <div className={styles.bar} dir={dir}>
      <nav className={styles.menus} aria-label={tr("Shop menu", "قائمة المتجر")}>
        {visible.length > 0 && (
          <Dropdown icon="fa-solid fa-list" label={tr("Categories", "الفئات")}>
            {(close) => <CategoryList categories={visible} onChoose={close} />}
          </Dropdown>
        )}
        <Dropdown icon="fa-solid fa-wand-magic-sparkles" label={tr("Recommendations", "توصيات لك")} wide>
          {(close) => <RecommendationList onChoose={close} />}
        </Dropdown>
        <Link className={styles.trigger} to="/client/offers">
          <i className="fa-solid fa-tags" aria-hidden="true"></i>
          <span>{tr("Offers", "العروض")}</span>
        </Link>
        <Link className={styles.trigger} to="/client/bundles">
          <i className="fa-solid fa-boxes-stacked" aria-hidden="true"></i>
          <span>{tr("Bundles", "الباقات")}</span>
        </Link>
      </nav>
      <DisplayToggles className={styles.toggles} />
    </div>
  );
}

export default ShopMenu;
