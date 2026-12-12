import { GalleryField, ImageField } from "../ui";

// Main picture + gallery. Each picture is a link from the web or a file
// uploaded from the device; both are saved with the product as URLs.
export default function ProductMediaFields({ form, errors, update, tr }) {
  return (
    <>
      <ImageField
        label={tr("Main image", "الصورة الرئيسية")}
        name="image"
        value={form.image}
        error={errors.image}
        hint={tr("Paste a link or upload a JPEG, PNG or WebP file", "الصق رابطًا أو ارفع ملف JPEG أو PNG أو WebP")}
        onChange={(url) => update("image", url)}
      />
      <GalleryField
        label={tr("Gallery images", "صور المعرض")}
        value={form.images}
        hint={tr("Optional extra pictures shown on the product page", "صور إضافية اختيارية تظهر في صفحة المنتج")}
        onChange={(urls) => update("images", urls)}
      />
    </>
  );
}
