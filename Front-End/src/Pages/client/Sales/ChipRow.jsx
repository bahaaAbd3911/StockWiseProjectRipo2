import { useCallback, useEffect, useRef, useState } from "react";

import { useLang } from "../../../hooks/useLang";
import styles from "./Sales.module.css";

// One row of buttons that scrolls sideways: swipe on phones, arrows with a
// mouse. The arrows only show while there is more to see on that side.
export default function ChipRow({ label, children }) {
  const { tr, isAr, dir } = useLang();
  const row = useRef(null);
  const [more, setMore] = useState({ before: false, after: false });

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const done = Math.abs(el.scrollLeft); // negative in right-to-left
    const before = done > 2;
    const after = done + el.clientWidth < el.scrollWidth - 2;
    setMore((m) => (m.before === before && m.after === after ? m : { before, after }));
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row.current);
    return () => observer.disconnect();
  }, [measure, children, dir]);

  const move = (step) =>
    row.current.scrollBy({
      left: step * (isAr ? -1 : 1) * row.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  const arrow = (step, visible, text) => (
    <button
      type="button"
      className={`${styles.arrow} ${visible ? "" : styles.arrowOff}`}
      disabled={!visible}
      aria-label={text}
      onClick={() => move(step)}
    >
      <i className={`fa-solid ${(step < 0) !== isAr ? "fa-chevron-left" : "fa-chevron-right"}`}></i>
    </button>
  );

  return (
    <div className={styles.chipRow} dir={dir}>
      {arrow(-1, more.before, tr("Previous", "السابق"))}
      <div className={styles.chipScroll} ref={row} onScroll={measure} role="group" aria-label={label}>
        {children}
      </div>
      {arrow(1, more.after, tr("Next", "التالي"))}
    </div>
  );
}
