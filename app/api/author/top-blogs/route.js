import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getTopPerformingBlog } from "@/lib/services/authorInsightsService";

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
    const topBlog = await getTopPerformingBlog(auth.user.id);
    return successResponse({ topBlog });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
