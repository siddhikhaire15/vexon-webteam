import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getDashboardStats } from "@/lib/services/dashboardService";

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  try {
    const stats = await getDashboardStats(auth.user.id);
    return successResponse(stats?.analytics?.sevenDayReadingActivity || []);
  } catch (error) {
    return errorResponse(error, 500);
  }
}
