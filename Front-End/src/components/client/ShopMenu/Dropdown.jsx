import { useEffect, useId, useRef, useState } from "react";

import styles from "./ShopMenu.module.css";

// A button that opens a panel under it. Closes on a click or focus outside,
// on Escape, and when `children` (a function) calls the close it is given.
function Dropdown({ icon, label, wide = false, children }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={styles.dropdown} ref={rootRef}>
      <button
        type="button"
        ref={buttonRef}
        className={`${styles.trigger} ${open ? styles.triggerOpen : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <i className={icon} aria-hidden="true"></i>
        <span>{label}</span>
        <i className={`fa-solid fa-chevron-down ${styles.chevron}`} aria-hidden="true"></i>
      </button>
      {open && (
        <div id={panelId} className={`${styles.panel} ${wide ? styles.panelWide : ""}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export default Dropdown;
