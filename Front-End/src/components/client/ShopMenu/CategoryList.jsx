import { useContext } from "react";
import { useNavigate } from "react-router";

import styles from "./ShopMenu.module.css";
import { AuthContext } from "../../../context/AuthContext";
import CategoryIcon from "../../common/CategoryIcon/CategoryIcon";
import { EMPTY_SEARCH_FILTERS } from "../../../data/clientUi";
import { useCatalog } from "../../../hooks/useCatalog";
import { useLang } from "../../../hooks/useLang";

// Every given category; a click opens the products page filtered to it.
function CategoryList({ categories, onChoose }) {
  const { setSearchFilters } = useContext(AuthContext);
  const { setCategories } = useCatalog();
  const { isAr } = useLang();
  const navigate = useNavigate();

  const open = (category) => {
    onChoose();
    setSearchFilters({ ...EMPTY_SEARCH_FILTERS, productCategoty: category.name });
    setCategories((prev) => prev.map((c) => ({ ...c, isSelected: c.id === category.id })));
    navigate("/client/products");
    window.scrollTo({ top: 0 });
  };

  return (
    <ul className={styles.list}>
      {categories.map((category) => (
        <li key={category.id}>
          <button type="button" className={styles.item} onClick={() => open(category)}>
            <span className={styles.itemIcon}>
              <CategoryIcon icon={category.icon} />
            </span>
            <span>{isAr ? category.nameAr : category.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default CategoryList;
