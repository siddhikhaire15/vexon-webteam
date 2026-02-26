import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { markNotificationRead } from "@/lib/services/notificationService";

export const dynamic = "force-dynamic";

export async function PUT(req, { params }) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  const routeParams = await params;
  const id = Number(routeParams?.id);
  if (!id || Number.isNaN(id)) return errorResponse("Invalid notification id", 400);

  try {
    const notification = await markNotificationRead(auth.user.id, id);
    if (!notification) return errorResponse("Notification not found", 404);
    return successResponse({ notification });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
