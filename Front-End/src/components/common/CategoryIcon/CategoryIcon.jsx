import { isImageIcon } from "../../../utils/categoryIcon";
import styles from "./CategoryIcon.module.css";

// Renders either kind. A picture is sized like a glyph (1em), so the same
// font-size / color rules that size the Font Awesome icon size it too.
// `as` is the wrapping element (i, div, span) and className its own classes.
export default function CategoryIcon({ icon, className = "", as: Tag = "i" }) {
  if (!icon) return null;
  if (isImageIcon(icon)) {
    return (
      <Tag className={className} aria-hidden="true">
        <img className={styles.img} src={icon} alt="" loading="lazy" />
      </Tag>
    );
  }
  return <Tag className={`${icon} ${className}`.trim()} aria-hidden="true" />;
}
