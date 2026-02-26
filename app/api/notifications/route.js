import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getNotifications } from "@/lib/services/notificationService";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  const { searchParams } = new URL(req.url);
  const limit = Number(searchParams.get("limit") || "20");

  try {
    const items = await getNotifications(auth.user.id, limit);
    return successResponse({ items });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
