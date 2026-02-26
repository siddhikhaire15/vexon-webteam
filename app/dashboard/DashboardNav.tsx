"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Overview", icon: "fa-solid fa-house" },
  { href: "/dashboard/saved", label: "Saved Blogs", icon: "fa-solid fa-bookmark" },
  { href: "/dashboard/liked", label: "Liked Blogs", icon: "fa-solid fa-heart" },
  { href: "/dashboard/activity", label: "Activity", icon: "fa-solid fa-chart-line" },
  { href: "/dashboard/profile", label: "Profile", icon: "fa-solid fa-user" },
  { href: "/dashboard/security", label: "Authors", icon: "fa-solid fa-feather" },
];

export default function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="dashboard-nav" aria-label="Dashboard navigation">
      {links.map((link) => {
        const isActive =
          pathname === link.href ||
          (link.href !== "/dashboard" && pathname.startsWith(`${link.href}/`));

        return (
          <Link key={link.href} href={link.href} className={`dashboard-nav-link${isActive ? " active" : ""}`}>
            <span className="nav-link-icon">
              <i className={link.icon} />
            </span>
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
