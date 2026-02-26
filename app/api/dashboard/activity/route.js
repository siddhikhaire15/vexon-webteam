import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getActivity } from "@/lib/services/dashboardService";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  try {
    const items = await getActivity(auth.user.id, 10);
    const res = successResponse({ items });
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (error) {
    return errorResponse(error, 500);
  }
}
