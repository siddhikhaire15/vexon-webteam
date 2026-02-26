import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import {
  createNotification,
  getAuthorWorkspaceUserIds,
  createNotificationsForUsers,
} from "@/lib/services/notificationService";

function canBroadcast(role) {
  const normalized = String(role || "").toLowerCase();
  return normalized === "author" || normalized === "editor" || normalized === "admin";
}

export const dynamic = "force-dynamic";

export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const title = String(body?.title || "").trim();
  const message = String(body?.message || "").trim();
  const type = String(body?.type || "system").trim().toLowerCase();
  const audience = String(body?.audience || "self").trim().toLowerCase();
  const targetUserId = Number(body?.userId || 0);

  if (!title) return errorResponse("title is required", 422);
  if (!message) return errorResponse("message is required", 422);

  try {
    if (audience === "authors") {
      if (!canBroadcast(auth.user?.role)) return errorResponse("Forbidden", 403);
      const userIds = await getAuthorWorkspaceUserIds();
      const inserted = await createNotificationsForUsers({ userIds, title, message, type });
      return successResponse({ inserted });
    }

    if (targetUserId > 0) {
      if (!canBroadcast(auth.user?.role)) return errorResponse("Forbidden", 403);
      const notification = await createNotification({
        userId: targetUserId,
        title,
        message,
        type,
      });
      return successResponse({ notification }, 201);
    }

    const notification = await createNotification({
      userId: auth.user.id,
      title,
      message,
      type,
    });
    return successResponse({ notification }, 201);
  } catch (error) {
    return errorResponse(error, 500);
  }
}
