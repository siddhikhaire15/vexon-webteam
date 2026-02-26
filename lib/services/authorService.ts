import { prisma } from "@/lib/prisma";

export type PublicAuthor = {
  id: number;
  name: string;
  email: string;
  image: string | null;
  joinedAt: Date;
  totalBlogs: number;
  latestBlog: {
    id: number;
    title: string;
    createdAt: Date;
    category: string | null;
  } | null;
};

type Options = {
  q?: string;
  limit?: number;
};

export async function getPublicAuthors({ q = "", limit = 200 }: Options = {}): Promise<PublicAuthor[]> {
  const search = String(q || "").trim();

  const users = await prisma.user.findMany({
    where: {
      blogs: {
        some: {
          status: "published",
        },
      },
      ...(search
        ? {
            OR: [{ name: { contains: search } }, { email: { contains: search } }],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      image: true,
      createdAt: true,
      blogs: {
        where: { status: "published" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, title: true, createdAt: true, category: true },
      },
      _count: {
        select: {
          blogs: true,
        },
      },
    },
    orderBy: [
      {
        blogs: {
          _count: "desc",
        },
      },
      { createdAt: "asc" },
    ],
    take: limit,
  });

  return users.map((u: {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
    image: string | null;
    createdAt: Date;
    blogs: { id: number; title: string; createdAt: Date; category: string | null }[];
    _count: { blogs: number };
  }) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.avatar || u.image || null,
    joinedAt: u.createdAt,
    totalBlogs: u._count.blogs,
    latestBlog: u.blogs[0] || null,
  }));
}
