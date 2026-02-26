import { NextRequest, NextResponse } from "next/server";

const ADMIN_PATHS = ["/admin"];
const USER_PROTECTED_PATHS = ["/dashboard"];
const AUTH_PATHS: string[] = [];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("token")?.value;
  const role = req.cookies.get("role")?.value?.toLowerCase();
  const status = req.cookies.get("status")?.value?.toUpperCase();

  if (pathname === "/") {
    if (!token) return NextResponse.next();

    if (status && status !== "ACTIVE") {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const homeTarget = role === "admin" ? "/admin" : "/dashboard";
    return NextResponse.redirect(new URL(homeTarget, req.url));
  }

  const isAdminRoute = ADMIN_PATHS.some((p) => pathname.startsWith(p));
  const isUserProtectedRoute = USER_PROTECTED_PATHS.some((p) => pathname.startsWith(p));
  const isAuthRoute = AUTH_PATHS.some((p) => pathname.startsWith(p));

  if (!isAdminRoute && !isUserProtectedRoute && !isAuthRoute) {
    return NextResponse.next();
  }

  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminRoute && role !== "admin") {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if ((isAdminRoute || isUserProtectedRoute) && status && status !== "ACTIVE") {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/admin/:path*", "/dashboard/:path*"],
};

