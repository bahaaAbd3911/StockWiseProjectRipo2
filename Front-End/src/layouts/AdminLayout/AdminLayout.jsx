import { Suspense } from "react";
import { Outlet } from "react-router";

import UserSettings from "../../components/common/UserSettings/UserSettings";
import PagesList from "../../components/admin/PagesList/PagesList";
import PageLoader from "../../components/admin/ui/PageLoader";
import { useLang } from "../../hooks/useLang";
import AdminGuard from "./AdminGuard";
import { usePageLoading } from "./usePageLoading";

import "./adminTheme.css";
import styles from "./AdminLayout.module.css";

// Sidebar + top settings bar; the active admin page renders in <Outlet />.
function AdminLayout() {
  const { dark, dir } = useLang();
  const loading = usePageLoading();

  return (
    <AdminGuard>
      <div className={`adminTheme ${dark ? "adminThemeDark" : ""}`} dir={dir}>
        <UserSettings />
        <div className={styles.mainContainerClass}>
          <PagesList />
          {/* The page renders (and starts loading its data) under the loader,
              which covers it until its first requests have finished. */}
          <main className={styles.content} aria-busy={loading}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
            {loading && <PageLoader overlay />}
          </main>
        </div>
      </div>
    </AdminGuard>
  );
}

export default AdminLayout;
