import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { propertyProfile } from "@/lib/property";
import type { AuthorizedStaff } from "@/lib/server/admin-auth";
import { signOut } from "./actions";
import { AdminLiveRefresh } from "./AdminLiveRefresh";
import { AdminMobileNav, AdminNav } from "./AdminNav";
import styles from "./admin.module.css";

type AdminShellProps = {
  staff: AuthorizedStaff;
  topbarLabel: string;
  topbarTitle: string;
  pendingCount?: number;
  children: ReactNode;
};

const mobileClasses = {
  button: styles.mobileMenu,
  backdrop: styles.mobileBackdrop,
  drawer: styles.mobileDrawer,
  drawerOpen: styles.mobileDrawerOpen,
  drawerHeader: styles.mobileDrawerHeader,
  closeButton: styles.mobileCloseButton,
  active: styles.mobileActiveNav,
  groupLabel: styles.navGroupLabel,
  badge: styles.navBadge,
};

export function AdminShell({
  staff,
  topbarLabel,
  topbarTitle,
  pendingCount,
  children,
}: AdminShellProps) {
  const initials = staff.email.slice(0, 2).toUpperCase();

  return (
    <main className={styles.dashboardShell}>
      <aside className={styles.sidebar}>
        <Link className={styles.adminBrand} href="/admin">
          <Image
            src={propertyProfile.logoSrc}
            alt={propertyProfile.displayName}
            width={48}
            height={48}
          />
          <div>
            <strong>{propertyProfile.shortName}</strong>
            <small>Admin workspace</small>
          </div>
        </Link>
        <AdminNav
          activeClassName={styles.activeNav}
          groupLabelClassName={styles.navGroupLabel}
          badgeClassName={styles.navBadge}
          pendingCount={pendingCount}
        />
        <div className={styles.sidebarFooter}>
          <span className={styles.statusDot} />
          <div>
            <strong>Live sync active</strong>
            <AdminLiveRefresh />
          </div>
        </div>
      </aside>

      <section className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <AdminMobileNav classes={mobileClasses} pendingCount={pendingCount} />
            <div className={styles.topbarContext}>
              <span>{topbarLabel}</span>
              <strong>{topbarTitle}</strong>
            </div>
          </div>

          <div className={styles.topbarRight}>
            <Link
              className={styles.viewSiteLink}
              href="/"
              target="_blank"
              rel="noreferrer"
            >
              View live site
            </Link>
            <div className={styles.adminIdentity}>
              <span>{initials}</span>
              <div>
                <strong>{staff.email}</strong>
                <small>{staff.role.replace("_", " ")}</small>
              </div>
              <form action={signOut}>
                <button type="submit">Sign out</button>
              </form>
            </div>
          </div>
        </header>

        <div className={styles.content}>{children}</div>
      </section>
    </main>
  );
}
