import { useContext, useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";

import styles from "./VideoHero.module.css";
import { AuthContext } from "../../../context/AuthContext";
import { EMPTY_SEARCH_FILTERS } from "../../../data/clientUi";
import { useLang } from "../../../hooks/useLang";

// Background video: "A Man Happy With His Purchase" from Pexels
// (https://www.pexels.com/video/a-man-happy-with-his-purchase-7619750/),
// Pexels License: free for commercial use, no attribution needed.
// To swap it, replace public/videos/hero.mp4 (short, muted, under ~10 MB).
// If it fails to load, an animated gradient shows instead.
const VIDEO_SRC = "/videos/hero.mp4";

// Home page banner: a looping background video with a headline and two buttons.
function VideoHero() {
  const { setSearchFilters } = useContext(AuthContext);
  const { tr, dir } = useLang();
  const navigate = useNavigate();
  const [videoFailed, setVideoFailed] = useState(false);

  const go = (to) => {
    setSearchFilters({ ...EMPTY_SEARCH_FILTERS });
    navigate(to);
    window.scrollTo({ top: 0 });
  };

  return (
    <section className={styles.hero} dir={dir}>
      {!videoFailed && (
        <video
          className={styles.video}
          src={VIDEO_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          onError={() => setVideoFailed(true)}
        />
      )}
      <div className={styles.overlay} />

      <motion.div
        className={styles.content}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
      >
        <h2 className={styles.title}>
          {tr("Trusted by Pros. Loved by Shoppers.", "موثوق من المحترفين. محبوب من المتسوقين.")}
        </h2>
        <span className={styles.line} />
        <p className={styles.text}>
          {tr(
            "From everyday essentials to the latest arrivals, StockWise brings quality products to your door — fast, simple and reliable.",
            "من الأساسيات اليومية إلى أحدث الوصولات، يوصل لك StockWise منتجات عالية الجودة إلى باب بيتك — بسرعة وسهولة وموثوقية."
          )}
        </p>
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={() => go("/client/products")}>
            {tr("View All Products", "عرض كل المنتجات")}
          </button>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => go("/client/products?sort=rating")}
          >
            {tr("Shop Best Sellers", "تسوق الأكثر مبيعًا")}
          </button>
        </div>
      </motion.div>
    </section>
  );
}

export default VideoHero;
