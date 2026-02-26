import { prisma } from "@/lib/prisma";
import { hashPassword, comparePassword, signJwt } from "@/lib/auth";
import crypto from "crypto";
import { sendPasswordResetEmail } from "@/util/email";

type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

type LoginInput = {
  email: string;
  password: string;
};

export async function isEmailRegistered(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  return Boolean(user);
}

async function createActivity(userId: number, action: string) {
  return prisma.activity.create({ data: { userId, action } });
}

export async function registerUser({ name, email, password }: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("Email already in use");

  const hashed = await hashPassword(password);

  // Enforce least privilege: all self-registrations are regular users.
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role: "user", status: "ACTIVE" },
  });

  const token = signJwt({ id: user.id, role: user.role, pwdChangedAt: new Date(user.passwordChangedAt).getTime() });
  await createActivity(user.id, "signup");
  return { user, token };
}

export async function loginUser({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Invalid credentials");
  if (user.blocked) throw new Error("Account is blocked");

  const match = await comparePassword(password, user.password);
  if (!match) throw new Error("Invalid credentials");

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const token = signJwt({ id: updated.id, role: updated.role, pwdChangedAt: new Date(updated.passwordChangedAt).getTime() });
  await createActivity(updated.id, "login");
  return { user: updated, token };
}

const RESET_TOKEN_TTL_MINUTES = 30;

function hashResetToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function sendPasswordReset(email: string, origin: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { emailExists: false, emailSent: false };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  // Keep only one active reset token per user.
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
  await prisma.passwordResetToken.create({
    data: {
      token: tokenHash,
      userId: user.id,
      expiresAt,
      used: false,
    },
  });

  const resetUrl = `${origin}/reset-password?token=${rawToken}`;
  await sendPasswordResetEmail(user.email, resetUrl);
  return { emailExists: true, emailSent: true };
}

export async function resetPassword(token: string, password: string) {
  const tokenHash = hashResetToken(token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { token: tokenHash },
    include: { user: true },
  });

  if (
    !record ||
    record.used ||
    record.expiresAt.getTime() < Date.now() ||
    !record.user
  ) {
    throw new Error("Invalid or expired token");
  }

  const hashed = await hashPassword(password);

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { password: hashed } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } }),
  ]);

  return true;
}
