import { prisma } from "@/lib/prisma";
import { comparePassword, hashPassword } from "@/lib/auth";

type ProfileUpdateData = {
  name?: string;
  image?: string | null;
  avatar?: string | null;
  bio?: string | null;
};

export async function getProfile(userId: number) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      image: true,
      avatar: true,
      bio: true,
      blocked: true,
      status: true,
      createdAt: true,
      lastLoginAt: true,
      passwordChangedAt: true,
    },
  });
}

export async function updateProfile(userId: number, data: ProfileUpdateData) {
  const updateData: ProfileUpdateData = {};
  if (data.name) updateData.name = data.name;
  if (typeof data.image !== "undefined") updateData.image = data.image;
  if (typeof data.avatar !== "undefined") updateData.avatar = data.avatar;
  if (typeof data.bio !== "undefined") updateData.bio = data.bio;

  const updated = await prisma.user.update({ where: { id: userId }, data: updateData });
  await prisma.activity.create({ data: { userId, action: "profile update" } });
  return updated;
}

export async function changePassword(userId: number, currentPassword: string, newPassword: string) {
  const dbUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!dbUser) throw new Error("User not found");

  const match = await comparePassword(currentPassword, dbUser.password);
  if (!match) throw new Error("Current password is incorrect");

  const hashed = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { password: hashed, passwordChangedAt: new Date() },
    }),
    prisma.passwordResetToken.deleteMany({ where: { userId } }),
    prisma.activity.create({ data: { userId, action: "password change" } }),
  ]);
  return true;
}
