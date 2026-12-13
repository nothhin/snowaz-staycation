"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { propertyProfile } from "@/lib/property";

type NavItem = {
  label: string;
  href: string;
  id: string;
  icon:
    | "overview"
    | "requests"
    | "calendar"
    | "confirmed"
    | "operations"
    | "prices"
    | "rules"
    | "settings";
};

const navGroups: readonly { title: string; items: readonly NavItem[] }[] = [
  {
    title: "Workspace",
    items: [
      { label: "Overview", href: "/admin#overview", id: "overview", icon: "overview" },
      { label: "Booking requests", href: "/admin#booking-requests", id: "booking-requests", icon: "requests" },
      { label: "Calendar", href: "/admin#calendar", id: "calendar", icon: "calendar" },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "Confirmed stays", href: "/admin/confirmed", id: "confirmed", icon: "confirmed" },
      { label: "Operations & finance", href: "/admin/operations", id: "operations", icon: "operations" },
      { label: "Price management", href: "/admin/prices", id: "prices", icon: "prices" },
    ],
  },
  {
    title: "Property",
    items: [
      { label: "Rates & rules", href: "/admin#guest-rules", id: "guest-rules", icon: "rules" },
      { label: "Settings", href: "/admin#settings", id: "settings", icon: "settings" },
    ],
  },
];

function NavIcon({ name }: { name: NavItem["icon"] }) {
  const common = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "overview":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "requests":
      return (
        <svg {...common}>
          <path d="M4 6h16v12H4z" />
          <path d="M4 13h4l2 2h4l2-2h4" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case "confirmed":
      return (
        <svg {...common}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    case "operations":
      return (
        <svg {...common}>
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M14 7h7v7" />
        </svg>
      );
    case "prices":
      return (
        <svg {...common}>
          <path d="M7 19V5h6a4 4 0 0 1 0 8H7" />
          <path d="M5 9h10M5 12h10" />
        </svg>
      );
    case "rules":
      return (
        <svg {...common}>
          <path d="M6 4h12a2 2 0 0 1 2 2v14l-4-2-4 2-4-2-4 2V6a2 2 0 0 1 2-2z" />
          <path d="M9 9h6M9 13h4" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

function useActiveSection() {
  const pathname = usePathname();
  const [hash, setHash] = useState("overview");
  useEffect(() => {
    const update = () => setHash(window.location.hash.slice(1) || "overview");
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, [pathname]);
  if (pathname === "/admin/confirmed") return "confirmed";
  if (pathname === "/admin/operations") return "operations";
  if (pathname === "/admin/prices") return "prices";
  return hash;
}

export function AdminNav({
  activeClassName,
  groupLabelClassName,
  badgeClassName,
  pendingCount,
}: {
  activeClassName: string;
  groupLabelClassName?: string;
  badgeClassName?: string;
  pendingCount?: number;
}) {
  const active = useActiveSection();
  return (
    <nav aria-label="Admin navigation">
      {navGroups.map((group) => (
        <div key={group.title} data-nav-group={group.title}>
          <p className={groupLabelClassName}>{group.title}</p>
          {group.items.map((item) => {
            const isRoute = !item.href.includes("#");
            const content = (
              <>
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
                {item.id === "booking-requests" &&
                typeof pendingCount === "number" &&
                pendingCount > 0 ? (
                  <em className={badgeClassName}>{pendingCount}</em>
                ) : null}
              </>
            );
            return isRoute ? (
              <Link
                className={active === item.id ? activeClassName : undefined}
                href={item.href}
                key={item.id}
              >
                {content}
              </Link>
            ) : (
              <a
                className={active === item.id ? activeClassName : undefined}
                href={item.href}
                key={item.id}
              >
                {content}
              </a>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

type MobileNavClasses = {
  button: string;
  backdrop: string;
  drawer: string;
  drawerOpen: string;
  drawerHeader: string;
  closeButton: string;
  active: string;
  groupLabel?: string;
  badge?: string;
};

export function AdminMobileNav({
  classes,
  pendingCount,
}: {
  classes: MobileNavClasses;
  pendingCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const active = useActiveSection();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const drawer = open
    ? createPortal(
        <div
          className={classes.backdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <aside
            id="mobile-admin-navigation"
            className={`${classes.drawer} ${classes.drawerOpen}`}
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
          >
            <div className={classes.drawerHeader}>
              <div>
                <strong>{propertyProfile.shortName}</strong>
                <small>Admin workspace</small>
              </div>
              <button
                className={classes.closeButton}
                type="button"
                aria-label="Close admin navigation"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <nav aria-label="Mobile admin navigation">
              {navGroups.map((group) => (
                <div key={group.title}>
                  <p className={classes.groupLabel}>{group.title}</p>
                  {group.items.map((item) => {
                    const isRoute = !item.href.includes("#");
                    const content = (
                      <>
                        <NavIcon name={item.icon} />
                        <span>{item.label}</span>
                        {item.id === "booking-requests" &&
                        typeof pendingCount === "number" &&
                        pendingCount > 0 ? (
                          <em className={classes.badge}>{pendingCount}</em>
                        ) : null}
                      </>
                    );
                    return isRoute ? (
                      <Link
                        className={active === item.id ? classes.active : undefined}
                        href={item.href}
                        key={item.id}
                        onClick={() => setOpen(false)}
                      >
                        {content}
                      </Link>
                    ) : (
                      <a
                        className={active === item.id ? classes.active : undefined}
                        href={item.href}
                        key={item.id}
                        onClick={() => setOpen(false)}
                      >
                        {content}
                      </a>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        className={classes.button}
        type="button"
        aria-label="Open admin navigation"
        aria-expanded={open}
        aria-controls="mobile-admin-navigation"
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
      {drawer}
    </>
  );
}
