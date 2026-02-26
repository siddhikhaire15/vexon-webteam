import { prisma } from "@/lib/prisma";
import { getCategories } from "@/lib/services/categoryService";

type UserQueryOptions = {
  page?: number;
  limit?: number;
  q?: string;
};

type BlogQueryOptions = {
  q?: string;
};

export async function getDashboardStats() {
  const [users, blogs, publishedBlogs, authors, categories, recentUsers, recentBlogs] = await Promise.all([
    prisma.user.count(),
    prisma.blog.count(),
    prisma.blog.count({ where: { status: "published" } }),
    prisma.user.count({ where: { role: "author" } }),
    getCategories(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, email: true, createdAt: true },
    }),
    prisma.blog.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, title: true, status: true, category: true, createdAt: true },
    }),
  ]);

  return {
    counts: { users, blogs, publishedBlogs, authors, categories: categories.length },
    recentUsers,
    recentBlogs,
  };
}

export async function getAllUsers({ page = 1, limit = 10, q = "" }: UserQueryOptions = {}) {
  const skip = (page - 1) * limit;
  const where = q
    ? {
        OR: [
          { name: { contains: q } },
          { email: { contains: q } },
          { role: { contains: q } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      select: { id: true, name: true, email: true, role: true, blocked: true, createdAt: true },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  };
}

export async function blockUser(id: number, blocked: boolean) {
  return prisma.user.update({ where: { id }, data: { blocked: Boolean(blocked) } });
}

export async function updateUserRole(id: number, role: "user" | "author") {
  return prisma.user.update({ where: { id }, data: { role } });
}

export async function deleteUser(id: number) {
  return prisma.user.delete({ where: { id } });
}

export async function getAllBlogs({ q = "" }: BlogQueryOptions = {}) {
  return prisma.blog.findMany({
    where: q
      ? {
          OR: [
            { title: { contains: q } },
            { content: { contains: q } },
            { category: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      status: true,
      tags: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
