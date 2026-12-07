import SearchBar from "../../../components/common/SearchBar/SearchBar";
import Products from "../../../components/client/Products/Products";
import SearchFilters from "../../../components/client/SearchFilters/SearchFilters";
import CatalogStatus from "../../../components/client/CatalogStatus/CatalogStatus";
import Footer from "../../../components/common/Footer/Footer";

import { useSearchParams } from "react-router";
import { useCatalog } from "../../../hooks/useCatalog";
import { useLang } from "../../../hooks/useLang";
import { searchAndResultContainerClass, arbSearchAndResultContainerClass } from "./ClientPage.module.css";

// ?sort= from the home page's "View All" links.
const SORTS = {
  rating: (a, b) => b.rating - a.rating || b.id - a.id,
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id,
};

function ClientProductsPage() {
  const { products: catalog } = useCatalog();
  const { isAr } = useLang();
  const [params] = useSearchParams();
  const sort = SORTS[params.get("sort")];
  const products = sort ? [...catalog].sort(sort) : catalog;

  return (
    <div style={{ overflowX: "hidden" }}>
      <SearchBar value={1} />
      <div className={`${searchAndResultContainerClass} ${isAr ? arbSearchAndResultContainerClass : ""}`}>
        <SearchFilters />
        <CatalogStatus>
          <Products productsProp={products} applyFilters />
        </CatalogStatus>
      </div>
      <Footer />
    </div>
  );
}

export default ClientProductsPage;
