// The light/dark switch and the Arabic/English switch. Used in the shop's top
// bar (next to the search box) and in the settings bar on pages without it.
import {
  DarkModeButtonClass,
  chooseLanguageClass,
  activeLangClass,
  settingArbClass,
  chooseLanguageContainerClass,
  activeModeClass,
  displayTogglesClass,
} from "./UserSettings.module.css";

import { useContext } from "react";
import { AuthContext } from "../../../context/AuthContext";
import { pressable } from "../../../utils/pressable";

// reverseInArabic: flip the switches' halves in Arabic. Needed where the
// surrounding row is not already right-to-left (the settings bar); the top
// bar mirrors itself with direction: rtl.
// showTheme / showLanguage: the top bar places the two switches on different
// sides of the search box, so it renders them separately.
function DisplayToggles({
  reverseInArabic = false,
  className = "",
  showTheme = true,
  showLanguage = true,
}) {
  const { dark, setDark, lang, setLang } = useContext(AuthContext);
  const flip = reverseInArabic && lang === "arb" ? settingArbClass : "";
  const chooseLang = (value) => {
    localStorage.setItem("lang", value);
    setLang(value);
  };

  return (
    <div className={`${displayTogglesClass} ${className}`}>
      {showTheme && (
        <div className={flip}>
          <div
            className={DarkModeButtonClass}
            aria-label={
              lang === "arb" ? "الوضع الفاتح أو الداكن" : "Light or dark mode"
            }
            title={
              lang === "arb" ? "الوضع الفاتح أو الداكن" : "Light or dark mode"
            }
            {...pressable(() => {
              localStorage.setItem(
                "theme",
                !JSON.parse(localStorage.getItem("theme")),
              );
              setDark(JSON.parse(localStorage.getItem("theme")));
            })}
          >
            <div className={dark === false ? activeModeClass : ""}>
              <i className="fa-solid fa-sun"></i>
            </div>
            <div className={dark === true ? activeModeClass : ""}>
              <i className="fa-solid fa-moon"></i>
            </div>
          </div>
        </div>
      )}
      {showLanguage && (
        <div className={`${chooseLanguageContainerClass} ${flip}`}>
          <div
            className={`${chooseLanguageClass} ${lang === "arb" ? activeLangClass : ""}`}
            aria-pressed={lang === "arb"}
            {...pressable(() => chooseLang("arb"))}
          >
            عربي
          </div>
          <div
            className={`${chooseLanguageClass} ${lang === "eng" ? activeLangClass : ""}`}
            aria-pressed={lang === "eng"}
            {...pressable(() => chooseLang("eng"))}
          >
            Eng
          </div>
        </div>
      )}
    </div>
  );
}

export default DisplayToggles;
