// Import Style
import {
  componentHeaderClass,
  arbComponentHeaderClass,
  viewAllButtonClass,
  arbViewAllButtonClass,
  darkComponentHeaderClass,
} from "./ComponentHeader.module.css";

// Import Hooks
import { useContext } from "react";
import { useNavigate } from "react-router";
import { AuthContext } from "../../../context/AuthContext";
import { EMPTY_SEARCH_FILTERS } from "../../../data/clientUi";

// A home page section title with "View All". `to` is where View All goes
// (e.g. "/client/products?sort=newest"); `filters` are search filters to start
// with there (e.g. a category). Old filters are cleared first, so the whole
// list shows. Without `to` there is no View All.
function ComponentHeader({ title, arbicTitle, to, filters }) {
  const { dark, lang, setSearchFilters } = useContext(AuthContext);
  const navigate = useNavigate();

  const viewAll = () => {
    setSearchFilters({ ...EMPTY_SEARCH_FILTERS, ...filters });
    navigate(to);
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <div
        className={`${componentHeaderClass} ${lang === "arb" ? arbComponentHeaderClass : ""} ${dark ? darkComponentHeaderClass : ""}`}
      >
        <h2>{lang === "arb" ? arbicTitle : title}</h2>
        {to && (
          <div
            className={`${viewAllButtonClass} ${arbViewAllButtonClass}`}
            role="link"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={viewAll}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                viewAll();
              }
            }}
          >
            <span>{lang === "arb" ? "عرض الكل" : "View All"}</span>
            <span>
              {lang === "arb" ? (
                <i className="fa-solid fa-arrow-left"></i>
              ) : (
                <i className="fa-solid fa-arrow-right"></i>
              )}
            </span>
          </div>
        )}
      </div>
    </>
  );
}

export default ComponentHeader;
