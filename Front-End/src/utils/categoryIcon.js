// A category's icon is a Font Awesome class ("fa-solid fa-laptop") or the URL
// of a picture (uploaded from the admin's device or linked from the web).
export const isImageIcon = (icon) => /^(https?:)?\/\//i.test(icon ?? "") || (icon ?? "").startsWith("/uploads/");
