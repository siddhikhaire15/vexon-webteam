"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Dashboard", icon: "fa-solid fa-house" },
  { href: "/admin/blogs", label: "Manage Blogs", icon: "fa-solid fa-newspaper" },
  { href: "/admin/users", label: "Manage Users", icon: "fa-solid fa-users" },
  { href: "/admin/profile", label: "Profile", icon: "fa-solid fa-user" },
];

export default function AdminDashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="dashboard-nav" aria-label="Admin dashboard navigation">
      {links.map((link) => {
        const isActive =
          pathname === link.href ||
          (link.href !== "/admin" && pathname.startsWith(`${link.href}/`));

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
