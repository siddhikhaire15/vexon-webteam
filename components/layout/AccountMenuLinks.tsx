"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type User = { role: string } | null;

export default function AccountMenuLinks() {
  const [user, setUser] = useState<User>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => (json?.success ? (json?.data?.user || null) : null))
      .catch(() => null)
      .then((u) => {
        if (!mounted) return;
        setUser(u);
        setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!loaded) return null;

  if (!user) {
    return (
      <>
        <li><Link href="/login">Login</Link></li>
        <li><Link href="/sigup">Sign Up</Link></li>
        <li><Link href="/forgot">Forgot Password</Link></li>
      </>
    );
  }

  const role = (user.role || "").toLowerCase();
  const homeHref = role === "admin" ? "/admin" : "/dashboard";

  return (
    <>
      <li><Link href={homeHref}>My Account</Link></li>
      <li><Link href="/dashboard/profile">Profile</Link></li>
      <li><Link href="/logout">Logout</Link></li>
    </>
  );
}
