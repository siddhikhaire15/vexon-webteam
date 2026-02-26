import { redirect } from "next/navigation";
import Layout from "@/components/layout/Layout";
import DashboardNav from "./DashboardNav";
import AuthorDashboardNav from "./AuthorDashboardNav";
import NotificationBell from "./NotificationBell";
import "./dashboard.css";

import { cookies, headers } from "next/headers";

function isAuthorWorkspaceRole(role: unknown) {
  const normalized = String(role || "").toLowerCase();
  return normalized === "author" || normalized === "editor" || normalized === "admin";
}

async function getUser() {
  // read the auth cookie from the incoming request
  const cookieStore = await cookies(); // cookies() returns a promise in server components
  const headerStore = await headers();
  const token = cookieStore.get("token")?.value;
  if (!token) return null;

  const forwardedHost = headerStore.get("x-forwarded-host");
  const host = forwardedHost || headerStore.get("host");
  const forwardedProto = headerStore.get("x-forwarded-proto");
  const protocol = forwardedProto || (host?.includes("localhost") ? "http" : "https");
  const baseUrl = host
    ? `${protocol}://${host}`
    : process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || "http://localhost:3000";

  // forward cookie to API so server-side fetch can authenticate
  const response = await fetch(`${baseUrl}/api/auth/me`, {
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

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();

  if (!user) {
    redirect("/login");
  }

  const isAuthor = isAuthorWorkspaceRole(user.role);

  return (
    <Layout headerStyle={1} footerStyle={1} disableEffects>
      <div className="dashboard-page sp">
        <div className="container dashboard-shell-container">
          <div className="row">
            <div className="col-lg-12">
              <section className="dashboard-top-shell">
                <div className="dashboard-topbar">
                  <div className="dashboard-header-area">
                    {isAuthor ? (
                      <>
                        <span className="dashboard-kicker">Creation Studio</span>
                        <h2>Author Control Center</h2>
                        <p>Create, manage, and publish premium blog content. Monitor your audience and platform metrics.</p>
                      </>
                    ) : (
                      <>
                        <span className="dashboard-kicker">Reader Workspace</span>
                        <h2>User Dashboard</h2>
                        <p>Your reading history, likes, saved posts, activity timeline, and account settings.</p>
                      </>
                    )}
                  </div>
                  <NotificationBell userName={user?.name} userImage={user?.avatar || user?.image || null} />
                </div>
                {isAuthor ? <AuthorDashboardNav /> : <DashboardNav />}
              </section>
            </div>
          </div>
          {children}
        </div>
      </div>
    </Layout>
  );
}
