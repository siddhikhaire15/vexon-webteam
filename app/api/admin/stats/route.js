import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getDashboardStats } from "@/lib/services/adminService";

export async function GET(req) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  try {
    const data = await getDashboardStats();
    return successResponse(data);
  } catch (error) {
    return errorResponse(error, 500);
  }
}

