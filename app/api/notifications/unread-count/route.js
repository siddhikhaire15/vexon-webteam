import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getUnreadNotificationCount } from "@/lib/services/notificationService";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  try {
    const count = await getUnreadNotificationCount(auth.user.id);
    return successResponse({ count });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
