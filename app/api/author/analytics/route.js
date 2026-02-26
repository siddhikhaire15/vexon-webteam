import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getAuthorAnalytics } from "@/lib/services/authorInsightsService";

export const dynamic = "force-dynamic";

function canAccessAuthorWorkspace(role) {
  const normalized = String(role || "").toLowerCase();
  return normalized === "author" || normalized === "editor" || normalized === "admin";
}

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;
  if (!canAccessAuthorWorkspace(auth.user?.role)) return errorResponse("Forbidden", 403);

  try {
    const analytics = await getAuthorAnalytics(auth.user.id);
    return successResponse(analytics);
  } catch (error) {
    return errorResponse(error, 500);
  }
}
