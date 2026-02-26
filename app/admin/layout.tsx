import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Layout from "@/components/layout/Layout";
import "./admin.css";

function canAccessAuthorWorkspace(role: unknown) {
  const normalized = String(role || "").toLowerCase();
  return normalized === "author" || normalized === "editor" || normalized === "admin";
}

async function getUser() {
  const cookieStore = await cookies(); // must await the promise
  const token = cookieStore.get("token")?.value;
  if (!token) return null;

  const response = await fetch("http://localhost:3000/api/auth/me", {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Cookie: `token=${token}`,
    },
  }).catch(() => null);

  if (!response?.ok) return null;
  const json = await response.json().catch(() => ({}));
  return json?.data?.user || null;
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) {
    redirect("/login");
  }
  const canAccess = canAccessAuthorWorkspace(user.role);
  if (!canAccess) {
    redirect("/dashboard");
  }

  return <Layout headerStyle={1} footerStyle={1}>{children}</Layout>;
}
