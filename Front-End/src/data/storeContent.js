// The content a store shows when its admin has not customised it (Store
// Settings -> Page content). Every field an admin fills in replaces the value
// here, for that store only; empty fields keep these, so a new store looks
// complete from the start.
export const DEFAULT_FEATURES = [
  { icon: "fa-solid fa-truck", name: "Free Shipping", nameAr: "توصيل مجاني", comment: "On All Orders", commentAr: "لكل الطلبات" },
  { icon: "fa-regular fa-eye-slash", name: "Secure Payment", nameAr: "دفع آمن", comment: "Cash On Delivery", commentAr: "عند الاستلام" },
  { icon: "fa-solid fa-clock-rotate-left", name: "Easy Return", nameAr: "سهولة إرجاع الطلبات", comment: "Within 7 Days", commentAr: "خلال سبع أيام" },
  { icon: "fa-solid fa-business-time", name: "24/7 Support", nameAr: "متاحون على مدار الساعة", comment: "We Are Here To Help", commentAr: "جاهزون للمساعدة" },
];

export const DEFAULT_FOOTER = {
  tagline: "",
  taglineAr: "",
  copyright: "2005 StockWise. All rights reserved",
  copyrightAr: "2005 ستوك وايز. جميع الحقوق محفوظة",
  social: {},
};

// Social networks a footer can link to: key -> Font Awesome icon.
export const SOCIAL_NETWORKS = {
  facebook: "fa-brands fa-facebook",
  instagram: "fa-brands fa-instagram",
  x: "fa-brands fa-x-twitter",
  youtube: "fa-brands fa-youtube",
  tiktok: "fa-brands fa-tiktok",
  whatsapp: "fa-brands fa-whatsapp",
  snapchat: "fa-brands fa-snapchat",
  linkedin: "fa-brands fa-linkedin",
};
