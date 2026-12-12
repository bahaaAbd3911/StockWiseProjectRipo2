import { useRef, useState } from "react";

import { uploadAdminImage } from "../../../api/catalog";
import { useToast } from "../../../hooks/useToast";

export const IMAGE_TYPES = "image/jpeg,image/png,image/webp";

// Opens the device's file picker and uploads the chosen pictures to the API
// (stored in the store's upload folder / bucket). onUploaded receives the
// public URLs, which the form then saves in the database with its record.
export function useImageUpload(onUploaded, { multiple = false } = {}) {
  const inputRef = useRef(null);
  const toast = useToast();
  const [uploading, setUploading] = useState(false);

  const onFiles = async (e) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // choosing the same file again still fires onChange
    if (!files.length) return;
    setUploading(true);
    const urls = [];
    for (const file of files) {
      try {
        urls.push(await uploadAdminImage(file));
      } catch (err) {
        toast.error(`${file.name}: ${err.message}`, `${file.name}: ${err.message}`);
      }
    }
    setUploading(false);
    if (urls.length) onUploaded(urls);
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={IMAGE_TYPES}
      multiple={multiple}
      hidden
      onChange={onFiles}
    />
  );

  return { pick: () => inputRef.current?.click(), uploading, fileInput };
}
