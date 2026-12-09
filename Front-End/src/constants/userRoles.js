// Must match the roles the backend accepts (customer, admin, super_admin).
// super_admin is the store owner: everything an admin can do, plus staff
// accounts, store settings and domains.
export const USER_ROLES = {
  super_admin: { en: "Super Admin", ar: "المدير العام", tone: "orange" },
  admin: { en: "Admin", ar: "مدير", tone: "purple" },
  customer: { en: "Customer", ar: "عميل", tone: "blue" },
};

// Roles that can open the admin panel.
export const isStaffRole = (role) => role === "admin" || role === "super_admin";

export const USER_STATUSES = {
  active: { en: "Active", ar: "نشط", tone: "green" },
  inactive: { en: "Inactive", ar: "غير نشط", tone: "red" },
};
