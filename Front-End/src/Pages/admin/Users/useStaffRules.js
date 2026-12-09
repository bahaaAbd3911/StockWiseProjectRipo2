import { useContext } from "react";

import { AuthContext } from "../../../context/AuthContext";
import { USER_ROLES, isStaffRole } from "../../../constants/userRoles";

// Mirrors the backend rule: plain admins manage customers only; staff accounts
// (admin, super_admin) are managed by the store owner (super admin).
export function useStaffRules() {
  const { isSuperAdmin } = useContext(AuthContext);
  return {
    isSuperAdmin,
    canManage: (user) => isSuperAdmin || !isStaffRole(user?.role),
    // Roles this person may give to an account.
    roles: isSuperAdmin ? USER_ROLES : { customer: USER_ROLES.customer },
  };
}
