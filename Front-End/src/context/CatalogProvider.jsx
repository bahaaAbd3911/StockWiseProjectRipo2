import { useCallback, useContext, useEffect, useState } from "react";

import { AuthContext } from "./AuthContext";
import { CatalogContext } from "./CatalogContext";
import { fetchCategories, fetchProducts } from "../api/catalog";

// Admins also get switched-off categories, so they can switch them back on.
const loadCatalog = (isAdmin, onFirst, onCategories) =>
  Promise.all([
    fetchProducts(false, onFirst),
    fetchCategories(isAdmin).then((list) => {
      onCategories?.(list);
      return list;
    }),
  ]);

export function CatalogProvider({ children }) {
  const { isAdmin } = useContext(AuthContext);
  // While status is "loading", products may already hold the newest ones, so
  // the home page can open before the whole catalog is here.
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");

  const apply = useCallback(([productList, categoryList]) => {
    setProducts(productList);
    setCategories(categoryList);
    setStatus("ready");
  }, []);

  const fail = useCallback((err) => {
    setError(err.message);
    setStatus("error");
  }, []);

  // Re-fetch after admin changes, orders (stock), reviews (ratings)…
  const reload = useCallback(() => loadCatalog(isAdmin).then(apply, fail), [isAdmin, apply, fail]);

  useEffect(() => {
    // Only fills an empty list: a list that is already complete is not cut short.
    const showFirst = (first) => setProducts((prev) => (prev.length > 0 ? prev : first));
    loadCatalog(isAdmin, showFirst, setCategories).then(apply, fail);
  }, [isAdmin, apply, fail]);

  return (
    <CatalogContext.Provider
      value={{ products, setProducts, categories, setCategories, status, error, reload }}
    >
      {children}
    </CatalogContext.Provider>
  );
}
