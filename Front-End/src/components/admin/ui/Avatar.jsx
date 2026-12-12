import { useState } from "react";

import { initials } from "../../../utils/format";
import styles from "./ui.module.css";

const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444", "#14b8a6"];

// The user's photo when there is one (and it loads), otherwise their initials.
export default function Avatar({ name, src, size = 40 }) {
  const [failed, setFailed] = useState(null); // the src that failed to load
  const color = COLORS[(name?.length ?? 0) % COLORS.length];
  const showPhoto = src && failed !== src;

  return (
    <span
      className={styles.avatar}
      style={{ width: size, height: size, fontSize: size * 0.38, background: showPhoto ? "var(--adm-soft)" : color }}
    >
      {showPhoto ? (
        <img className={styles.avatarImg} src={src} alt="" loading="lazy" onError={() => setFailed(src)} />
      ) : (
        initials(name)
      )}
    </span>
  );
}
