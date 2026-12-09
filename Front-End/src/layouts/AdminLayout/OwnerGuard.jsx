import { useContext } from "react";

import { AuthContext } from "../../context/AuthContext";
import { useLang } from "../../hooks/useLang";
import AccessNotice from "../../components/common/AccessNotice/AccessNotice";

// Pages only the store owner (super admin) may open: store settings and domains.
// Runs inside AdminGuard, so the user is already a signed-in admin here.
// (The backend enforces the same rule on those API calls.)
export default function OwnerGuard({ children }) {
  const { isSuperAdmin } = useContext(AuthContext);
  const { tr } = useLang();

  if (!isSuperAdmin) {
    return (
      <AccessNotice
        icon="fa-solid fa-user-shield"
        title={tr("Super admin only", "للمدير العام فقط")}
        text={tr(
          "Only the store owner (super admin) can open this page.",
          "فقط مالك المتجر (المدير العام) يمكنه فتح هذه الصفحة.",
        )}
      />
    );
  }

  return children;
}
