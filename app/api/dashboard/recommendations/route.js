import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getRecommendations } from "@/lib/services/dashboardService";

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  try {
    const items = await getRecommendations(auth.user.id);
    return successResponse({ items });
  } catch (error) {
    return errorResponse(error, 500);
  }
}