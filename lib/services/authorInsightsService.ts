import { prisma } from "@/lib/prisma";

type AuthorAnalytics = {
  totalBlogs: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  draftBlogs: number;
  publishedBlogs: number;
};

type TopPerformingBlog = {
  id: number;
  title: string;
  views: number;
  likes: number;
  comments: number;
} | null;

type CountRow = {
  blogId: number;
  total: number | bigint | string;
};

type BasicBlog = {
  id: number;
  title: string;
  views: number | null;
};

type RankedBlog = {
  id: number;
  title: string;
  views: number;
  likes: number;
  comments: number;
  score: number;
};

function isPrismaCode(error: unknown, code: string) {
  return Boolean((error as { code?: string })?.code === code);
}

function isMissingTableOrColumnError(error: unknown) {
  return isPrismaCode(error, "P2021") || isPrismaCode(error, "P2022");
}

function toInt(value: number | bigint | string | null | undefined) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "bigint") return Number(value);
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function getCommentsCountByBlogIds(blogIds: number[]): Promise<Map<number, number>> {
  if (!blogIds.length) return new Map<number, number>();
  const placeholders = blogIds.map(() => "?").join(", ");

  try {
    const rows = (await prisma.$queryRawUnsafe(
      `
        SELECT blog_id AS blogId, COUNT(*) AS total
        FROM blog_comments
        WHERE blog_id IN (${placeholders})
        GROUP BY blog_id
      `,
      ...blogIds,
    )) as CountRow[];

    return new Map<number, number>(rows.map((row) => [toInt(row.blogId), toInt(row.total)]));
  } catch (error) {
    if (isMissingTableOrColumnError(error)) return new Map<number, number>();
    throw error;
  }
}

async function getLikesCountByBlogIds(blogIds: number[]): Promise<Map<number, number>> {
  if (!blogIds.length) return new Map<number, number>();

  try {
    const rows = await prisma.likedPost.groupBy({
      by: ["blogId"],
      where: { blogId: { in: blogIds } },
      _count: { blogId: true },
    });

    return new Map<number, number>(
      rows.map((row: { blogId: number; _count: { blogId: number } }) => [row.blogId, toInt(row._count?.blogId)]),
    );
  } catch (error) {
    if (isMissingTableOrColumnError(error)) return new Map<number, number>();
    throw error;
  }
}

export async function getAuthorAnalytics(userId: number): Promise<AuthorAnalytics> {
  const [totalBlogs, publishedBlogs, draftBlogs, viewsAggregate, authoredBlogs] = await Promise.all([
    prisma.blog.count({ where: { authorId: userId } }),
    prisma.blog.count({ where: { authorId: userId, status: "published" } }).catch(() => 0),
    prisma.blog.count({ where: { authorId: userId, status: "draft" } }).catch(() => 0),
    prisma.blog.aggregate({
      where: { authorId: userId },
      _sum: { views: true },
    }),
    prisma.blog.findMany({
      where: { authorId: userId },
      select: { id: true },
    }),
  ]);

  const blogIds = authoredBlogs.map((blog: { id: number }) => blog.id);
  const totalViews = toInt(viewsAggregate?._sum?.views);

  const [likesCount, commentsMap]: [number, Map<number, number>] = await Promise.all([
    prisma.likedPost.count({
      where: {
        blog: { authorId: userId },
      },
    }).catch((error: unknown) => {
      if (isMissingTableOrColumnError(error)) return 0;
      throw error;
    }),
    getCommentsCountByBlogIds(blogIds),
  ]);

  const totalComments = Array.from(commentsMap.values()).reduce<number>(
    (sum, value) => sum + toInt(value),
    0,
  );

  return {
    totalBlogs: toInt(totalBlogs),
    totalViews: toInt(totalViews),
    totalLikes: toInt(likesCount),
    totalComments: toInt(totalComments),
    draftBlogs: toInt(draftBlogs),
    publishedBlogs: toInt(publishedBlogs),
  };
}

export async function getTopPerformingBlog(userId: number): Promise<TopPerformingBlog> {
  let blogs: BasicBlog[] = await prisma.blog.findMany({
    where: {
      authorId: userId,
      status: "published",
    },
    orderBy: [{ views: "desc" }, { createdAt: "desc" }],
    take: 30,
    select: {
      id: true,
      title: true,
      views: true,
    },
  });

  if (!blogs.length) {
    blogs = await prisma.blog.findMany({
      where: { authorId: userId },
      orderBy: [{ views: "desc" }, { createdAt: "desc" }],
      take: 30,
      select: {
        id: true,
        title: true,
        views: true,
      },
    });
  }

  if (!blogs.length) return null;

  const blogIds = blogs.map((blog: BasicBlog) => blog.id);
  const [likesMap, commentsMap] = await Promise.all([
    getLikesCountByBlogIds(blogIds),
    getCommentsCountByBlogIds(blogIds),
  ]);

  const ranked: RankedBlog[] = blogs
    .map((blog: BasicBlog) => {
      const views = toInt(blog.views);
      const likes = toInt(likesMap.get(blog.id) || 0);
      const comments = toInt(commentsMap.get(blog.id) || 0);
      const score = views + likes * 4 + comments * 6;
      return {
        id: blog.id,
        title: blog.title,
        views,
        likes,
        comments,
        score,
      };
    })
    .sort((a: RankedBlog, b: RankedBlog) => b.score - a.score || b.views - a.views || b.likes - a.likes || b.comments - a.comments);

  const best = ranked[0];
  if (!best) return null;

  return {
    id: best.id,
    title: best.title,
    views: best.views,
    likes: best.likes,
    comments: best.comments,
  };
}
