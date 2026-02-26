import { prisma } from "@/lib/prisma";

type RawCommentRow = {
  id: number;
  blogId: number;
  userId: number;
  comment: string;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type CommentItem = {
  id: number;
  blogId: number;
  userId: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: number;
    name: string;
    image: string | null;
  };
};

type RawUserRow = {
  id: number;
  name: string;
  image?: string | null;
  avatar?: string | null;
};

let ensureCommentsTablePromise: Promise<void> | null = null;

function isMissingColumnError(error: unknown) {
  return Boolean((error as { code?: string })?.code === "P2022");
}

async function ensureCommentsTable() {
  if (!ensureCommentsTablePromise) {
    ensureCommentsTablePromise = prisma
      .$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS blog_comments (
          id INT NOT NULL AUTO_INCREMENT,
          blog_id INT NOT NULL,
          user_id INT NOT NULL,
          comment TEXT NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          INDEX idx_blog_comments_blog_created (blog_id, created_at),
          INDEX idx_blog_comments_user_created (user_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `)
      .then(() => undefined)
      .catch((error: unknown) => {
        ensureCommentsTablePromise = null;
        throw error;
      });
  }

  return ensureCommentsTablePromise;
}

async function getCommentUsers(userIds: number[]): Promise<RawUserRow[]> {
  if (!userIds.length) return [];

  try {
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, avatar: true, image: true },
    });
    return users as RawUserRow[];
  } catch (error) {
    if (!isMissingColumnError(error)) throw error;
  }

  try {
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, image: true },
    });
    return (users as { id: number; name: string; image: string | null }[]).map((user) => ({
      ...user,
      avatar: null,
    }));
  } catch (error) {
    if (!isMissingColumnError(error)) throw error;
  }

  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true },
  });
  return (users as { id: number; name: string }[]).map((user) => ({
    ...user,
    avatar: null,
    image: null,
  }));
}

async function toCommentItems(rows: RawCommentRow[]): Promise<CommentItem[]> {
  const userIds = Array.from(new Set(rows.map((row) => row.userId)));
  const users = await getCommentUsers(userIds);

  const userMap = new Map(
    users.map((user: RawUserRow) => [
      user.id,
      {
        id: user.id,
        name: user.name,
        image: user.avatar || user.image || null,
      },
    ]),
  );

  return rows.map((row) => ({
    id: row.id,
    blogId: row.blogId,
    userId: row.userId,
    comment: row.comment,
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
    user:
      userMap.get(row.userId) || {
        id: row.userId,
        name: "User",
        image: null,
      },
  }));
}

export async function getBlogComments(blogId: number, limit = 100): Promise<CommentItem[]> {
  await ensureCommentsTable();

  const rows = (await prisma.$queryRawUnsafe(
    `
      SELECT
        id AS id,
        blog_id AS blogId,
        user_id AS userId,
        comment AS comment,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM blog_comments
      WHERE blog_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `,
    blogId,
    limit,
  )) as RawCommentRow[];

  return toCommentItems(rows);
}

export async function createBlogComment(blogId: number, userId: number, comment: string): Promise<CommentItem> {
  await ensureCommentsTable();

  await prisma.$executeRawUnsafe(
    `
      INSERT INTO blog_comments (blog_id, user_id, comment)
      VALUES (?, ?, ?)
    `,
    blogId,
    userId,
    comment,
  );

  const rows = (await prisma.$queryRawUnsafe(
    `
      SELECT
        id AS id,
        blog_id AS blogId,
        user_id AS userId,
        comment AS comment,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM blog_comments
      WHERE blog_id = ? AND user_id = ? AND comment = ?
      ORDER BY id DESC
      LIMIT 1
    `,
    blogId,
    userId,
    comment,
  )) as RawCommentRow[];

  let items = await toCommentItems(rows);
  if (!items.length) {
    const fallbackRows = (await prisma.$queryRawUnsafe(
      `
        SELECT
          id AS id,
          blog_id AS blogId,
          user_id AS userId,
          comment AS comment,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM blog_comments
        WHERE blog_id = ? AND user_id = ?
        ORDER BY id DESC
        LIMIT 1
      `,
      blogId,
      userId,
    )) as RawCommentRow[];

    items = await toCommentItems(fallbackRows);
  }

  if (!items.length) {
    throw new Error("Failed to create comment");
  }
  return items[0];
}

export async function deleteBlogComment(commentId: number, userId: number): Promise<boolean> {
  await ensureCommentsTable();

  const result = await prisma.$executeRawUnsafe(
    `
      DELETE FROM blog_comments
      WHERE id = ? AND user_id = ?
    `,
    commentId,
    userId,
  );

  return Number(result) > 0;
}
