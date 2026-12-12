import { useContext } from "react";
import { useNavigate } from "react-router";

import styles from "./CategoryBar.module.css";
import { AuthContext } from "../../../context/AuthContext";
import CategoryIcon from "../../common/CategoryIcon/CategoryIcon";
import { EMPTY_SEARCH_FILTERS } from "../../../data/clientUi";
import { useCatalog } from "../../../hooks/useCatalog";
import { useLang } from "../../../hooks/useLang";

// A strip of every active category above the home page video. Clicking one
// opens the products page filtered to that category ("All" clears the filter).
function CategoryBar() {
  const { setSearchFilters } = useContext(AuthContext);
  const { categories, setCategories } = useCatalog();
  const { tr, isAr, dir } = useLang();
  const navigate = useNavigate();

  const visible = categories.filter((c) => c.isActive !== false);
  if (visible.length === 0) return null;

  const open = (category) => {
    setSearchFilters({ ...EMPTY_SEARCH_FILTERS, productCategoty: category ? category.name : "" });
    setCategories((prev) => prev.map((c) => ({ ...c, isSelected: !!category && c.id === category.id })));
    navigate("/client/products");
    window.scrollTo({ top: 0 });
  };

  return (
    <nav className={styles.bar} dir={dir} aria-label={tr("Shop by category", "تسوق حسب الفئة")}>
      <ul className={styles.list}>
        <li>
          <button type="button" className={`${styles.item} ${styles.all}`} onClick={() => open(null)}>
            <i className="fa-solid fa-border-all" aria-hidden="true"></i>
            <span>{tr("All Products", "كل المنتجات")}</span>
          </button>
        </li>
        {visible.map((category) => (
          <li key={category.id}>
            <button type="button" className={styles.item} onClick={() => open(category)}>
              <CategoryIcon icon={category.icon} />
              <span>{isAr ? category.nameAr : category.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default CategoryBar;
