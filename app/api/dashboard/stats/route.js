import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getDashboardStats } from "@/lib/services/dashboardService";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  try {
    const data = await getDashboardStats(auth.user.id);
    const res = successResponse(data);
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (error) {
    return errorResponse(error, 500);
  }
}
