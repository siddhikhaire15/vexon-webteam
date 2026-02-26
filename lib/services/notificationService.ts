import { prisma } from "@/lib/prisma";

export type NotificationType = "like" | "comment" | "publish" | "system" | "account";

export type NotificationItem = {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

type RawNotificationRow = {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: string;
  isRead: number | boolean;
  createdAt: Date | string;
};

let ensureNotificationsTablePromise: Promise<void> | null = null;

function toBool(value: boolean | number | null | undefined) {
  if (typeof value === "boolean") return value;
  return Number(value || 0) > 0;
}

function toInt(value: number | bigint | string | null | undefined) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "bigint") return Number(value);
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isPrismaCode(error: unknown, code: string) {
  return Boolean((error as { code?: string })?.code === code);
}

function isMissingColumnError(error: unknown) {
  return isPrismaCode(error, "P2022");
}

function mapRows(rows: RawNotificationRow[]): NotificationItem[] {
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    title: row.title,
    message: row.message,
    type: row.type,
    isRead: toBool(row.isRead),
    createdAt: new Date(row.createdAt).toISOString(),
  }));
}

export async function ensureNotificationsTable() {
  if (!ensureNotificationsTablePromise) {
    ensureNotificationsTablePromise = prisma
      .$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS notifications (
          id INT NOT NULL AUTO_INCREMENT,
          user_id INT NOT NULL,
          title VARCHAR(180) NOT NULL,
          message TEXT NOT NULL,
          type VARCHAR(40) NOT NULL DEFAULT 'system',
          is_read TINYINT(1) NOT NULL DEFAULT 0,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          INDEX idx_notifications_user_created (user_id, created_at),
          INDEX idx_notifications_user_read (user_id, is_read)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `)
      .then(() => undefined)
      .catch((error: unknown) => {
        ensureNotificationsTablePromise = null;
        throw error;
      });
  }

  return ensureNotificationsTablePromise;
}

export async function createNotification(params: {
  userId: number;
  title: string;
  message: string;
  type?: NotificationType | string;
}) {
  await ensureNotificationsTable();
  const { userId, title, message, type = "system" } = params;

  await prisma.$executeRawUnsafe(
    `
      INSERT INTO notifications (user_id, title, message, type, is_read)
      VALUES (?, ?, ?, ?, 0)
    `,
    userId,
    String(title || "").trim(),
    String(message || "").trim(),
    String(type || "system").trim().toLowerCase(),
  );

  const rows = (await prisma.$queryRawUnsafe(
    `
      SELECT
        id AS id,
        user_id AS userId,
        title AS title,
        message AS message,
        type AS type,
        is_read AS isRead,
        created_at AS createdAt
      FROM notifications
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT 1
    `,
    userId,
  )) as RawNotificationRow[];

  return mapRows(rows)[0] || null;
}

export async function createNotificationsForUsers(params: {
  userIds: number[];
  title: string;
  message: string;
  type?: NotificationType | string;
}) {
  await ensureNotificationsTable();
  const userIds = Array.from(new Set((params.userIds || []).map((id) => Number(id)).filter((id) => id > 0)));
  if (!userIds.length) return 0;

  const values: string[] = [];
  const queryParams: Array<number | string> = [];

  userIds.forEach((userId) => {
    values.push("(?, ?, ?, ?, 0)");
    queryParams.push(
      userId,
      String(params.title || "").trim(),
      String(params.message || "").trim(),
      String(params.type || "system").trim().toLowerCase(),
    );
  });

  const inserted = await prisma.$executeRawUnsafe(
    `
      INSERT INTO notifications (user_id, title, message, type, is_read)
      VALUES ${values.join(", ")}
    `,
    ...queryParams,
  );

  return toInt(inserted);
}

export async function getNotifications(userId: number, limit = 20) {
  await ensureNotificationsTable();
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);

  const rows = (await prisma.$queryRawUnsafe(
    `
      SELECT
        id AS id,
        user_id AS userId,
        title AS title,
        message AS message,
        type AS type,
        is_read AS isRead,
        created_at AS createdAt
      FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT ?
    `,
    userId,
    safeLimit,
  )) as RawNotificationRow[];

  return mapRows(rows);
}

export async function getUnreadNotificationCount(userId: number) {
  await ensureNotificationsTable();

  const rows = (await prisma.$queryRawUnsafe(
    `
      SELECT COUNT(*) AS total
      FROM notifications
      WHERE user_id = ? AND is_read = 0
    `,
    userId,
  )) as { total: number | bigint | string }[];

  return toInt(rows?.[0]?.total);
}

export async function markNotificationRead(userId: number, notificationId: number) {
  await ensureNotificationsTable();

  const updated = await prisma.$executeRawUnsafe(
    `
      UPDATE notifications
      SET is_read = 1
      WHERE id = ? AND user_id = ?
    `,
    notificationId,
    userId,
  );

  if (!toInt(updated)) return null;

  const rows = (await prisma.$queryRawUnsafe(
    `
      SELECT
        id AS id,
        user_id AS userId,
        title AS title,
        message AS message,
        type AS type,
        is_read AS isRead,
        created_at AS createdAt
      FROM notifications
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `,
    notificationId,
    userId,
  )) as RawNotificationRow[];

  return mapRows(rows)[0] || null;
}

type ActiveUserIdRow = { id: number };

async function queryActiveUsersByWhere(where: any): Promise<number[]> {
  try {
    const rows = (await prisma.user.findMany({
      where: {
        blocked: false,
        status: "ACTIVE",
        ...where,
      },
      select: { id: true },
    })) as ActiveUserIdRow[];
    return rows.map((row) => row.id);
  } catch (error) {
    if (!isMissingColumnError(error)) throw error;
    const rows = (await prisma.user.findMany({
      where,
      select: { id: true },
    })) as ActiveUserIdRow[];
    return rows.map((row) => row.id);
  }
}

export async function getAuthorWorkspaceUserIds(options?: { excludeUserId?: number }) {
  const ids = await queryActiveUsersByWhere({
    role: { in: ["author", "editor", "admin"] },
  });
  const excludeId = Number(options?.excludeUserId || 0);
  return excludeId ? ids.filter((id) => id !== excludeId) : ids;
}

export async function getActiveUserIds(options?: { excludeUserId?: number }) {
  const ids = await queryActiveUsersByWhere({});
  const excludeId = Number(options?.excludeUserId || 0);
  return excludeId ? ids.filter((id) => id !== excludeId) : ids;
}
