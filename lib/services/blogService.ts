import { prisma } from "@/lib/prisma";

type PublishedBlogsOptions = {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  sort?: "recent" | "views";
};

type BlogInput = {
  title: string;
  content: string;
  image?: string;
  category?: string;
  tags?: string | null;
  status?: "draft" | "published";
  authorId?: number | null;
};

type BlogUpdateInput = {
  title?: string;
  content?: string;
  image?: string;
  category?: string;
  tags?: string;
  status?: "draft" | "published";
};

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function generateUniqueSlug(title: string, excludeId?: number) {
  const base = slugify(title) || `blog-${Date.now()}`;
  let slug = base;
  let attempt = 1;

  while (true) {
    const existing = await prisma.blog.findFirst({
      where: {
        slug,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) return slug;
    attempt += 1;
    slug = `${base}-${attempt}`;
  }
}

export async function getPublishedBlogs({ page = 1, limit = 10, q = "", category, sort = "recent" }: PublishedBlogsOptions) {
  const skip = (page - 1) * limit;
  const orderBy =
    sort === "views"
      ? [{ views: "desc" as const }, { createdAt: "desc" as const }]
      : [{ createdAt: "desc" as const }];

  const baseWhere = {
    ...(q
      ? {
          OR: [{ title: { contains: q } }, { content: { contains: q } }],
        }
      : {}),
    ...(category ? { category } : {}),
  };

  let items: {
    id: number;
    title: string;
    image: string | null;
    category: string | null;
    views?: number | null;
    createdAt: Date;
    author?: { name: string } | null;
  }[] = [];
  let total = 0;

  try {
    const where = { status: "published", ...baseWhere };
    [items, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          image: true,
          category: true,
          views: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      }),
      prisma.blog.count({ where }),
    ]);
  } catch {
    // Backward-compatible fallback for legacy DBs without status field aligned yet.
    [items, total] = await Promise.all([
      prisma.blog.findMany({
        where: baseWhere,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          image: true,
          category: true,
          views: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      }),
      prisma.blog.count({ where: baseWhere }),
    ]);
  }

  const mapped = items.map((b) => ({
    id: b.id,
    title: b.title,
    img: b.image || "blog1-image1.png",
    category: b.category || "General",
    author: b.author?.name || "Admin",
    views: b.views ?? 0,
    date: b.createdAt.toISOString().split("T")[0],
  }));

  return { items: mapped, total, page, limit };
}

export async function createBlog({ title, content, image, category, tags, status = "draft", authorId }: BlogInput) {
  const slug = await generateUniqueSlug(title);
  const blog = await prisma.blog.create({
    data: {
      title,
      content,
      image,
      category,
      tags,
      status,
      publishedAt: status === "published" ? new Date() : null,
      slug,
      authorId: authorId ?? null,
    },
  });
  return blog;
}

export async function getBlogById(id: number) {
  return prisma.blog.findUnique({ where: { id } });
}

export async function updateBlog(id: number, { title, content, image, category, tags, status }: BlogUpdateInput) {
  const data: any = { title, content, image, category };
  if (typeof tags !== "undefined") data.tags = tags;

  if (status) {
    data.status = status;
    data.publishedAt = status === "published" ? new Date() : null;
  }

  if (title) data.slug = await generateUniqueSlug(title, id);

  return prisma.blog.update({ where: { id }, data });
}

export async function deleteBlog(id: number) {
  return prisma.blog.delete({ where: { id } });
}

export async function incrementViews(id: number) {
  return prisma.blog.update({ where: { id }, data: { views: { increment: 1 } } });
}
