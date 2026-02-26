"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Overview", icon: "fa-solid fa-chart-line" },
  { href: "/dashboard/create-blog", label: "Create Blog", icon: "fa-solid fa-pen-nib" },
  { href: "/dashboard/manage-blogs", label: "Manage Blogs", icon: "fa-solid fa-newspaper" },
  { href: "/dashboard/categories", label: "Categories", icon: "fa-solid fa-layer-group" },
  { href: "/dashboard/profile", label: "Profile", icon: "fa-solid fa-user" },
];

export default function AuthorDashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="dashboard-nav" aria-label="Author dashboard navigation">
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
