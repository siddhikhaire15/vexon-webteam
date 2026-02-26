"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type User = {
  role?: string | null;
} | null;

function normalizeRole(role?: string | null) {
  return String(role || "").toLowerCase();
}

type Props = {
  className?: string;
  label?: string;
  children?: ReactNode;
};

export default function AuthHomeLink({ className, label = "Home", children }: Props) {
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

  const href = useMemo(() => {
    if (!loaded || !user) return "/";
    const role = normalizeRole(user.role);
    if (role === "admin") return "/admin";
    return "/dashboard";
  }, [loaded, user]);

  return (
    <Link href={href} className={className}>
      {children || label}
    </Link>
  );
}
