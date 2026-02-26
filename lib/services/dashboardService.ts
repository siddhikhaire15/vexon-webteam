import { prisma } from "@/lib/prisma";
import { getCategories } from "@/lib/services/categoryService";
import { createNotification } from "@/lib/services/notificationService";

function isPrismaCode(error: unknown, code: string) {
  return Boolean((error as { code?: string })?.code === code);
}

function isMissingLikedPostTableError(error: unknown) {
  if (!isPrismaCode(error, "P2021")) return false;
  const message = String((error as { message?: string })?.message || "").toLowerCase();
  return message.includes("likedpost");
}

function isMissingColumnError(error: unknown) {
  return isPrismaCode(error, "P2022");
}

function isMissingTableError(error: unknown) {
  return isPrismaCode(error, "P2021");
}

async function getDashboardUserSafe(userId: number) {
  try {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        image: true,
        avatar: true,
        bio: true,
        createdAt: true,
        lastLoginAt: true,
        passwordChangedAt: true,
        status: true,
      },
    });
  } catch (error) {
    if (!isMissingColumnError(error)) throw error;

    const legacyUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        lastLoginAt: true,
        passwordChangedAt: true,
        status: true,
      },
    });

    if (!legacyUser) return null;
    return {
      ...legacyUser,
      image: null,
      avatar: null,
      bio: null,
    };
  }
}

async function getLikedCountSafe(userId: number) {
  try {
    return await prisma.likedPost.count({ where: { userId } });
  } catch (error) {
    if (isMissingLikedPostTableError(error)) return 0;
    throw error;
  }
}

async function getCommentsPostedCountSafe(userId: number) {
  try {
    const rows = (await prisma.$queryRawUnsafe(
      `
        SELECT COUNT(*) AS total
        FROM blog_comments
        WHERE user_id = ?
      `,
      userId,
    )) as { total: number | bigint | string }[];

    const total = rows?.[0]?.total ?? 0;
    return Number(total) || 0;
  } catch (error) {
    if (isMissingTableError(error)) {
      return prisma.activity.count({
        where: {
          userId,
          OR: [{ action: { contains: "comment" } }, { action: { contains: "Comment" } }],
        },
      });
    }
    throw error;
  }
}

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dayKey(date: Date) {
  return date.toISOString().split("T")[0];
}

export async function addActivity(userId: number, action: string) {
  return prisma.activity.create({ data: { userId, action } });
}

export async function trackBlogView(userId: number, blogId: number) {
  const blog = await prisma.blog.findUnique({ where: { id: blogId }, select: { id: true, status: true } });
  if (!blog) throw new Error("Blog not found");

  await prisma.$transaction([
    prisma.blogView.create({ data: { userId, blogId } }),
    prisma.blog.update({ where: { id: blogId }, data: { views: { increment: 1 } } }),
    prisma.activity.create({ data: { userId, action: "blog viewed" } }),
  ]);

  return true;
}

export async function saveBlog(userId: number, blogId: number) {
  const blog = await prisma.blog.findUnique({ where: { id: blogId }, select: { id: true } });
  if (!blog) throw new Error("Blog not found");

  await prisma.savedPost.upsert({
    where: { userId_blogId: { userId, blogId } },
    update: { savedAt: new Date() },
    create: { userId, blogId },
  });

  await prisma.activity.create({ data: { userId, action: "blog saved" } });
  return true;
}

export async function unsaveBlog(userId: number, blogId: number) {
  const result = await prisma.savedPost.deleteMany({ where: { userId, blogId } });
  if (result.count > 0) {
    await prisma.activity.create({ data: { userId, action: "blog unsaved" } });
  }
  return true;
}

export async function likeBlog(userId: number, blogId: number) {
  const blog = await prisma.blog.findUnique({
    where: { id: blogId },
    select: { id: true, title: true, authorId: true },
  });
  if (!blog) throw new Error("Blog not found");

  try {
    await prisma.likedPost.upsert({
      where: { userId_blogId: { userId, blogId } },
      update: { likedAt: new Date() },
      create: { userId, blogId },
    });
  } catch (error) {
    if (!isMissingLikedPostTableError(error)) throw error;
    return true;
  }

  await prisma.activity.create({ data: { userId, action: "blog liked" } });

  // Best-effort notifications should not block the action.
  try {
    await createNotification({
      userId,
      title: "Blog liked",
      message: `You liked "${blog.title}".`,
      type: "like",
    });

    if (blog.authorId && blog.authorId !== userId) {
      await createNotification({
        userId: blog.authorId,
        title: "New like on your blog",
        message: `"${blog.title}" received a new like.`,
        type: "like",
      });
    }
  } catch {
    // swallow notification errors
  }

  return true;
}

export async function unlikeBlog(userId: number, blogId: number) {
  let result;
  try {
    result = await prisma.likedPost.deleteMany({ where: { userId, blogId } });
  } catch (error) {
    if (!isMissingLikedPostTableError(error)) throw error;
    return true;
  }

  if (result.count > 0) {
    await prisma.activity.create({ data: { userId, action: "blog unliked" } });
  }
  return true;
}

export async function getRecentViews(userId: number, take = 8) {
  const items = await prisma.blogView.findMany({
    where: { userId },
    orderBy: { viewedAt: "desc" },
    take: Math.max(take * 8, 64),
    include: {
      blog: {
        select: {
          id: true,
          title: true,
          image: true,
          category: true,
          slug: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      },
    },
  });

  const uniqueItems: typeof items = [];
  const seenBlogIds = new Set<number>();

  for (const item of items) {
    if (!item.blog?.id) continue;
    if (seenBlogIds.has(item.blog.id)) continue;
    seenBlogIds.add(item.blog.id);
    uniqueItems.push(item);
    if (uniqueItems.length >= take) break;
  }

  return uniqueItems;
}

export async function getSavedBlogs(userId: number) {
  return prisma.savedPost.findMany({
    where: { userId },
    orderBy: { savedAt: "desc" },
    include: {
      blog: {
        select: {
          id: true,
          title: true,
          image: true,
          category: true,
          slug: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      },
    },
  });
}

export async function getLikedBlogs(userId: number) {
  try {
    return await prisma.likedPost.findMany({
      where: { userId },
      orderBy: { likedAt: "desc" },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
            image: true,
            category: true,
            slug: true,
            createdAt: true,
            author: { select: { name: true } },
          },
        },
      },
    });
  } catch (error) {
    if (isMissingLikedPostTableError(error)) return [];
    throw error;
  }
}

export async function getActivity(userId: number, take = 10) {
  return prisma.activity.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export async function getDashboardStats(userId: number) {
  const likedCountPromise = getLikedCountSafe(userId);
  const commentsPostedCountPromise = getCommentsPostedCountSafe(userId);

  const [user, views, saved, liked, activity, commentsPostedCount, recentViews] = await Promise.all([
    getDashboardUserSafe(userId),
    prisma.blogView.findMany({
      where: { userId },
      include: { blog: { select: { id: true, title: true, category: true, slug: true } } },
      orderBy: { viewedAt: "desc" },
      take: 500,
    }),
    prisma.savedPost.count({ where: { userId } }),
    likedCountPromise,
    prisma.activity.count({ where: { userId } }),
    commentsPostedCountPromise,
    prisma.blogView.findMany({
      where: { userId },
      include: { blog: { select: { id: true, title: true, slug: true, category: true } } },
      orderBy: { viewedAt: "desc" },
      take: 1,
    }),
  ]);

  const normalizedRole = String(user?.role || "").toLowerCase();
  const canManageAuthorWorkspace =
    normalizedRole === "author" || normalizedRole === "editor" || normalizedRole === "admin";

  let totalBlogs = 0;
  let publishedBlogs = 0;
  let draftBlogs = 0;
  let totalCategories = 0;

  if (canManageAuthorWorkspace) {
    try {
      const [allCount, publishedCount, draftCount, categories] = await Promise.all([
        prisma.blog.count({ where: { authorId: userId } }),
        prisma.blog.count({ where: { authorId: userId, status: "published" } }),
        prisma.blog.count({ where: { authorId: userId, status: "draft" } }),
        getCategories(),
      ]);

      totalBlogs = allCount;
      publishedBlogs = publishedCount;
      draftBlogs = draftCount;
      totalCategories = categories.length;
    } catch {
      const [allCount, categories] = await Promise.all([
        prisma.blog.count({ where: { authorId: userId } }),
        getCategories(),
      ]);
      totalBlogs = allCount;
      publishedBlogs = allCount;
      draftBlogs = 0;
      totalCategories = categories.length;
    }
  }

  const categoryCounts = views.reduce((acc: Record<string, number>, v: { blog?: { category?: string | null } | null }) => {
    const key = v.blog?.category || "General";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const categoryEntries = Object.entries(categoryCounts) as [string, number][];
  const mostReadCategory = categoryEntries.sort((a, b) => b[1] - a[1])[0]?.[0] || "General";

  const now = new Date();
  const sevenDayMap: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    sevenDayMap[dayKey(startOfDay(d))] = 0;
  }

  views.forEach((v: { viewedAt: Date }) => {
    const k = dayKey(startOfDay(v.viewedAt));
    if (k in sevenDayMap) sevenDayMap[k] += 1;
  });

  const sevenDayReadingActivity = Object.entries(sevenDayMap).map(([date, count]: [string, number]) => ({ date, count }));

  return {
    user,
    stats: {
      blogsReadCount: views.length,
      likedBlogsCount: liked,
      savedBlogsCount: saved,
      commentsPostedCount,
      activityCount: activity,
      lastVisit: user?.lastLoginAt || null,
      totalBlogs,
      publishedBlogs,
      draftBlogs,
      totalCategories,
    },
    analytics: {
      totalBlogsRead: views.length,
      mostReadCategory,
      lastViewedBlog: recentViews[0]?.blog || null,
      sevenDayReadingActivity,
    },
  };
}

export async function getRecommendations(userId: number) {
  const views = await prisma.blogView.findMany({
    where: { userId },
    include: { blog: { select: { category: true } } },
    take: 200,
  });

  const viewedBlogIds = new Set(
    views
      .map((v: { blogId: number }) => v.blogId)
      .filter((id: number): id is number => typeof id === "number"),
  );

  const categoryCounts = views.reduce((acc: Record<string, number>, v: { blog?: { category?: string | null } | null }) => {
    const key = v.blog?.category || "General";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const categoryEntries = Object.entries(categoryCounts) as [string, number][];
  const mostReadCategory = categoryEntries.sort((a, b) => b[1] - a[1])[0]?.[0];

  let items = await prisma.blog.findMany({
    where: {
      status: "published",
      ...(mostReadCategory ? { category: mostReadCategory } : {}),
      ...(viewedBlogIds.size ? { id: { notIn: Array.from(viewedBlogIds) } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: { id: true, title: true, image: true, category: true, slug: true },
  });

  if (!items.length) {
    items = await prisma.blog.findMany({
      where: {
        status: "published",
      },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, title: true, image: true, category: true, slug: true },
    });
  }

  return items;
}

export async function getFeaturedAuthors(limit = 8) {
  const users = await prisma.user.findMany({
    where: {
      blogs: {
        some: {
          status: "published",
        },
      },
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
        select: { id: true, title: true, createdAt: true },
      },
      _count: {
        select: {
          blogs: true,
        },
      },
    },
    orderBy: {
      blogs: {
        _count: "desc",
      },
    },
    take: limit,
  });

  if (users.length) {
    return users.map((u: any) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.avatar || u.image || null,
      joinedAt: u.createdAt,
      totalBlogs: u._count.blogs,
      latestBlog: u.blogs[0] || null,
    }));
  }

  const fallbackUsers = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      image: true,
      createdAt: true,
      _count: {
        select: {
          blogs: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  return fallbackUsers.map((u: any) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.avatar || u.image || null,
    joinedAt: u.createdAt,
    totalBlogs: u._count.blogs,
    latestBlog: null,
  }));
}
