// Import Style
import {
  userSettingsContainerClass,
  userPhotoClass,
  userSettingsContainerArbClass,
  settingArbClass,
  darkBgClass,
  signSettingsClass,
  startScrollClass,
  listContainerClass,
} from "./UserSettings.module.css";

// Import Hooks
import { useState, useContext, useEffect } from "react";
import { AuthContext } from "../../../context/AuthContext";
import { useNavigate } from "react-router";
import DisplayToggles from "./DisplayToggles";

// The settings bar (sign in / account menu, light/dark, language). Shop pages
// with the search bar don't use it: the switches sit in the search bar there.
// It stays on pages without one (sign in/up, account pages, admin, platform).


function UserSettings() {
  const [scrollPosition, setScrollPosition] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  let navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrollPosition(window.scrollY);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);
  const { dark, lang, isSign, isAdmin, user, signOut, openProfileTab } =
    useContext(AuthContext);
  return (
    <>
      <div
        className={`${userSettingsContainerClass} ${lang === "arb" ? userSettingsContainerArbClass : ""} ${dark ? darkBgClass : ""} ${scrollPosition > 100 ? startScrollClass : ""}`}
      >
        <div className={lang === "arb" ? settingArbClass : ""}>
          <div className={signSettingsClass}>
            {isSign ? (
              <>
                <div>
                  {user?.image ? (
                    <img className={userPhotoClass} src={user.image} alt="" />
                  ) : (
                    <i className="fa-solid fa-user"></i>
                  )}
                </div>
                <div>{user?.userFullName}</div>
                <div
                  onClick={() => {
                    setIsOpen((prev) => !prev);
                  }}
                >
                  {!isOpen && <i className="fa-solid fa-angle-down"></i>}
                  {isOpen && <i className="fa-solid fa-angle-up"></i>}
                </div>
                {isOpen && (
                  <>
                    <div className={listContainerClass}>
                      {isAdmin && (
                        <div
                          onClick={() => {
                            setIsOpen(false);
                            navigate("/admin");
                          }}
                        >
                          <span>{lang === "arb" ? "لوحة التحكم" : "Admin Panel"}</span>
                          <span>
                            <i className="fa-solid fa-gauge"></i>
                          </span>
                        </div>
                      )}
                      <div
                        onClick={() => {
                          setIsOpen(false);
                          openProfileTab(0);
                          navigate("/client/profile");
                        }}
                      >
                        <span>
                          {lang === "arb" ? "الصفحة الشخصية" : "Profile"}
                        </span>
                        <span>
                          <i className="fa-solid fa-user"></i>
                        </span>
                      </div>
                      <div
                        onClick={() => {
                          setIsOpen(false);
                          signOut();
                          navigate("/client/home");
                        }}
                      >
                        <span>
                          {lang === "arb" ? "تسجيل الخروج" : "Sign Out"}
                        </span>
                        <span>
                          <i className="fa-solid fa-right-from-bracket"></i>
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <div
                  onClick={() => {
                    navigate("/signIn");
                  }}
                >
                  {lang === "arb" ? "تسجيل الدخول" : "Sign In"}
                </div>
                <div
                  onClick={() => {
                    navigate("/signUp");
                  }}
                >
                  {lang === "arb" ? "انشاء حساب" : "Sign Up"}
                </div>
              </>
            )}
          </div>
        </div>
        <DisplayToggles reverseInArabic />
      </div>
    </>
  );
}
export default UserSettings;
