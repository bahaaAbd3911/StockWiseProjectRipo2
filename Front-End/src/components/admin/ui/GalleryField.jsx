import { useState } from "react";

import { useLang } from "../../../hooks/useLang";
import Button from "./Button";
import FormField from "./FormField";
import IconButton from "./IconButton";
import { useImageUpload } from "./useImageUpload.jsx";
import styles from "./ui.module.css";

// A list of pictures: add links from the web and/or upload several files from
// the device. `value` is an array of URLs, saved in the database by the form.
export default function GalleryField({ label, value, onChange, error, hint, max = 19 }) {
  const { tr } = useLang();
  const [link, setLink] = useState("");
  const urls = value.filter((u) => u.trim());
  const full = urls.length >= max;
  const add = (more) => onChange([...urls, ...more].slice(0, max));
  const { pick, uploading, fileInput } = useImageUpload(add, { multiple: true });

  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    add([url]);
    setLink("");
  };

  return (
    <FormField label={label} error={error} hint={hint} id="galleryLink">
      <div className={styles.gallery}>
        {urls.length > 0 && (
          <div className={styles.galleryGrid}>
            {urls.map((url, i) => (
              <div className={styles.galleryItem} key={`${url}-${i}`}>
                <img src={url} alt="" />
                <IconButton
                  icon="fa-solid fa-xmark"
                  danger
                  label={tr("Remove", "إزالة")}
                  onClick={() => onChange(urls.filter((_, k) => k !== i))}
                />
              </div>
            ))}
          </div>
        )}

        <div className={styles.galleryAdd}>
          <input
            id="galleryLink"
            type="url"
            className={styles.input}
            placeholder={tr("Paste an image link (https://…)", "الصق رابط صورة (https://…)")}
            value={link}
            disabled={full}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
          />
          <Button variant="ghost" icon="fa-solid fa-link" disabled={full || !link.trim()} onClick={addLink}>
            {tr("Add link", "إضافة رابط")}
          </Button>
          <Button variant="outline" icon={uploading ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-upload"} disabled={full || uploading} onClick={pick}>
            {uploading ? tr("Uploading…", "جارٍ الرفع…") : tr("Upload from device", "رفع من الجهاز")}
          </Button>
        </div>
        {fileInput}
      </div>
    </FormField>
  );
}
