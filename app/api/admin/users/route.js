import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getAllUsers } from "@/lib/services/adminService";

export async function GET(req) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "10");
    const q = searchParams.get("q") || "";

    const data = await getAllUsers({ page, limit, q });
    return successResponse(data);
  } catch (error) {
    return errorResponse(error, 500);
  }
}

