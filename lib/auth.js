import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const JWT_EXPIRES_IN = "7d";

const COOKIE_NAME = "token";
const ROLE_COOKIE_NAME = "role";
const STATUS_COOKIE_NAME = "status";

function normalizeRole(role) {
  return typeof role === "string" ? role.toLowerCase() : "";
}

function normalizeStatus(status) {
  return typeof status === "string" ? status.toUpperCase() : "";
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV !== "production") {
    return "dev-only-jwt-secret-change-in-env";
  }
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

export function signJwt(payload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
}

export function verifyJwt(token) {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

export async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function setAuthCookie(res, token) {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function setRoleCookie(res, role) {
  res.cookies.set(ROLE_COOKIE_NAME, normalizeRole(role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function setStatusCookie(res, status) {
  res.cookies.set(STATUS_COOKIE_NAME, normalizeStatus(status), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function clearAuthCookie(res) {
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(ROLE_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(STATUS_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export function getTokenFromRequest(req) {
  const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }
  return null;
}

export async function getCurrentUser(req) {
  const token = getTokenFromRequest(req);
  if (!token) return null;

  const decoded = verifyJwt(token);
  if (!decoded || !decoded.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
  });

  if (!user) return null;
  if (user.blocked || normalizeStatus(user.status) !== "ACTIVE") return null;

  if (!decoded.pwdChangedAt) return null;
  const tokenPwdTs = Number(decoded.pwdChangedAt);
  const currentPwdTs = new Date(user.passwordChangedAt).getTime();
  if (Number.isNaN(tokenPwdTs) || currentPwdTs > tokenPwdTs) return null;

  return user;
}

export function requireAuth(req, role) {
  return (async () => {
    const user = await getCurrentUser(req);
    if (!user) {
      return {
        authorized: false,
        response: NextResponse.json(
          { success: false, error: "Unauthorized" },
          { status: 401 }
        ),
      };
    }

    if (role && normalizeRole(user.role) !== normalizeRole(role)) {
      return {
        authorized: false,
        response: NextResponse.json(
          { success: false, error: "Forbidden" },
          { status: 403 }
        ),
      };
    }

    return { authorized: true, user };
  })();
}

