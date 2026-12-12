import { useState } from "react";

import { useLang } from "../../../hooks/useLang";
import Button from "./Button";
import FormField from "./FormField";
import { useImageUpload } from "./useImageUpload.jsx";
import styles from "./ui.module.css";

// One picture: paste a link from the web OR upload a file from the device.
// Either way `value` ends up as a URL that the form saves in the database.
export default function ImageField({ label, name, value, onChange, error, hint, placeholder = "https://…" }) {
  const { tr } = useLang();
  const [broken, setBroken] = useState(false);
  const { pick, uploading, fileInput } = useImageUpload(([url]) => {
    setBroken(false);
    onChange(url);
  });
  const set = (url) => {
    setBroken(false);
    onChange(url);
  };

  return (
    <FormField label={label} error={error} hint={hint} id={name}>
      <div className={styles.imageField}>
        <div className={`${styles.imageThumb} ${error ? styles.inputError : ""}`}>
          {value && !broken ? (
            <img src={value} alt="" onError={() => setBroken(true)} />
          ) : (
            <i className={broken ? "fa-solid fa-triangle-exclamation" : "fa-regular fa-image"} />
          )}
        </div>

        <div className={styles.imageControls}>
          <input
            id={name}
            name={name}
            type="url"
            className={`${styles.input} ${error ? styles.inputError : ""}`}
            placeholder={placeholder}
            value={value}
            onChange={(e) => set(e.target.value)}
          />
          <div className={styles.imageActions}>
            <Button variant="outline" icon={uploading ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-upload"} disabled={uploading} onClick={pick}>
              {uploading ? tr("Uploading…", "جارٍ الرفع…") : tr("Upload from device", "رفع من الجهاز")}
            </Button>
            {value && (
              <Button variant="ghost" icon="fa-solid fa-xmark" onClick={() => set("")}>
                {tr("Remove", "إزالة")}
              </Button>
            )}
          </div>
        </div>
        {fileInput}
      </div>
    </FormField>
  );
}
