// Import Style
import {
  SearchBarContainerClass,
  SearchBarLangIsArbContainerClass,
  inputContainerClass,
  cartAndFavoriteContainerClass,
  logoContainerClass,
  searchAndIconsContainerClass,
  logoDarkClass,
  cartAndFavoriteContainerDarkClass,
  profileBtnContainerClass,
  heartLoveClass,
  shoppingCartClass,
  navLabelClass,
  iconWrapClass,
  countBadgeClass,
  togglesClass,
  themeToggleClass,
  langToggleClass,
  searchGroupClass,
  phoneOnlyClass,
} from "./SearchBar.module.css";
import DisplayToggles from "../UserSettings/DisplayToggles";

// Import Hooks
import { useContext } from "react";
import { useShop } from "../../../hooks/useShop";
import { AuthContext } from "../../../context/AuthContext";
import { useLocation, useNavigate } from "react-router";
import { useBrand } from "../../../hooks/useBrand";
import BrandMark from "../BrandLogo/BrandMark";
import { pressable } from "../../../utils/pressable";

// Import Motion
import { motion } from "motion/react";

// Import Images

// withShopMenu: set on the home page, whose menu row (ShopMenu) under this bar
// already has Offers, Bundles and the switches (on phones the switches are in
// this bar on every page).
function SearchBar({ withShopMenu = false }) {
  const {
    dark,
    lang,
    setSearchFilters,
    searchFilters,
    openProfileTab,
    isSign,
    isAdmin,
    user,
  } = useContext(AuthContext);
  const { cartCount, favorites, requireSignIn } = useShop();
  // Cart / favorites / profile all live in the profile page tabs.
  const openTab = (index) => {
    if (index !== 0 && !requireSignIn()) return;
    openProfileTab(index);
    navigate("/client/profile");
  };
  const brand = useBrand();
  let navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <>
      <motion.div
        className={`${SearchBarContainerClass} ${lang === "arb" ? SearchBarLangIsArbContainerClass : ""}`}
        initial={{ opacity: 0, x: -100 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
      >
        <div
          className={logoContainerClass}
          aria-label={lang === "arb" ? "الصفحة الرئيسية" : "Home"}
          {...pressable(() => navigate("/client/home"))}
        >
          <div>
            <BrandMark />
          </div>
          <div className={dark ? logoDarkClass : ""}>
            {brand.first}
            <span>{brand.rest}</span>
          </div>
        </div>
        <div className={searchAndIconsContainerClass}>
          <div className={searchGroupClass}>
            <DisplayToggles
              showTheme={false}
              className={`${togglesClass} ${langToggleClass} ${withShopMenu ? phoneOnlyClass : ""}`}
            />
            <div className={inputContainerClass}>
              <i
                className="fa-solid fa-magnifying-glass"
                aria-hidden="true"
              ></i>
              <input
                type="search"
                aria-label={lang === "arb" ? "بحث" : "Search"}
                value={searchFilters.productName}
                placeholder={
                  lang === "arb"
                    ? "أبحث عن المنتج الذي تريده"
                    : "Search for your product"
                }
                onChange={(e) => {
                  setSearchFilters((prev) => ({
                    ...prev,
                    productName: e.target.value,
                  }));
                  // Results are shown on the products page.
                  if (pathname !== "/client/products")
                    navigate("/client/products");
                }}
              />
            </div>
            <DisplayToggles
              showLanguage={false}
              className={`${togglesClass} ${themeToggleClass} ${withShopMenu ? phoneOnlyClass : ""}`}
            />
          </div>
          <div
            className={`${cartAndFavoriteContainerClass}  ${dark ? cartAndFavoriteContainerDarkClass : ""}`}
          >
            {!withShopMenu && (
              <>
                <div
                  className={heartLoveClass}
                  title={lang === "arb" ? "العروض" : "Offers"}
                  aria-label={lang === "arb" ? "العروض" : "Offers"}
                  {...pressable(() => navigate("/client/offers"))}
                >
                  <small className={navLabelClass}>
                    {lang === "arb" ? "العروض" : "Offers"}
                  </small>
                  <span className={iconWrapClass}>
                    <i className="fa-solid fa-tags"></i>
                  </span>
                </div>
                <div
                  className={heartLoveClass}
                  title={lang === "arb" ? "الباقات" : "Bundles"}
                  aria-label={lang === "arb" ? "الباقات" : "Bundles"}
                  {...pressable(() => navigate("/client/bundles"))}
                >
                  <small className={navLabelClass}>
                    {lang === "arb" ? "الباقات" : "Bundles"}
                  </small>
                  <span className={iconWrapClass}>
                    <i className="fa-solid fa-boxes-stacked"></i>
                  </span>
                </div>
              </>
            )}
            <div
              className={heartLoveClass}
              title={lang === "arb" ? "المفضلة" : "Favorites"}
              aria-label={lang === "arb" ? "المفضلة" : "Favorites"}
              {...pressable(() => openTab(3))}
            >
              <small className={navLabelClass}>
                {lang === "arb" ? "المفضلة" : "Favorites"}
              </small>
              <span className={iconWrapClass}>
                <i className="fa-solid fa-heart"></i>
                {favorites.length > 0 && (
                  <b className={countBadgeClass}>{favorites.length}</b>
                )}
              </span>
            </div>
            <div
              className={shoppingCartClass}
              title={lang === "arb" ? "سلة التسوق" : "Cart"}
              aria-label={lang === "arb" ? "سلة التسوق" : "Cart"}
              {...pressable(() => openTab(2))}
            >
              <small className={navLabelClass}>
                {lang === "arb" ? "السلة" : "Cart"}
              </small>
              <span className={iconWrapClass}>
                <i className="fa-solid fa-cart-shopping"></i>
                {cartCount > 0 && (
                  <b className={countBadgeClass}>{cartCount}</b>
                )}
              </span>
            </div>
            {isAdmin && (
              <div
                className={heartLoveClass}
                title={lang === "arb" ? "لوحة التحكم" : "Admin Panel"}
                aria-label={lang === "arb" ? "لوحة التحكم" : "Admin Panel"}
                {...pressable(() => navigate("/admin"))}
              >
                <small className={navLabelClass}>
                  {lang === "arb" ? "لوحة التحكم" : "Admin"}
                </small>
                <span className={iconWrapClass}>
                  <i className="fa-solid fa-gauge"></i>
                </span>
              </div>
            )}
            <div
              className={profileBtnContainerClass}
              title={isSign ? (lang === "arb" ? "الصفحة الشخصية" : "Profile") : lang === "arb" ? "تسجيل الدخول" : "Sign in"}
              aria-label={lang === "arb" ? "الصفحة الشخصية" : "Profile"}
              {...pressable(() => (isSign ? openTab(0) : navigate("/signIn")))}
            >
              <small className={navLabelClass}>
                {isSign
                  ? lang === "arb"
                    ? "حسابي"
                    : "Profile"
                  : lang === "arb"
                    ? "تسجيل الدخول"
                    : "Sign in"}
              </small>
              <span className={iconWrapClass}>
                {user?.image ? (
                  <img src={user.image} alt="" />
                ) : (
                  <i
                    className={`fa-solid ${isSign ? "fa-user" : "fa-right-to-bracket"}`}
                  ></i>
                )}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}

export default SearchBar;
