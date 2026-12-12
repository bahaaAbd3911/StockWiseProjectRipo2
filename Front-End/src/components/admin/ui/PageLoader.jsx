import { useLang } from "../../../hooks/useLang";
import styles from "./ui.module.css";

// Spinner shown in the admin content area while a page (its code or its data) loads.
// overlay: cover the page that is loading underneath, instead of taking its place.
export default function PageLoader({ overlay = false }) {
  const { tr } = useLang();
  return (
    <div className={`${styles.pageLoader} ${overlay ? styles.pageLoaderOverlay : ""}`} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <p>{tr("Loading…", "جارٍ التحميل…")}</p>
    </div>
  );
}
