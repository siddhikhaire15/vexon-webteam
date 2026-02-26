import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { saveBlog, unsaveBlog } from "@/lib/services/dashboardService";

export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const blogId = Number(body?.blogId);
  if (!blogId) return errorResponse("blogId is required", 400);

  try {
    await saveBlog(auth.user.id, blogId);
    return successResponse({});
  } catch (error) {
    if (error?.message === "Blog not found") return errorResponse(error.message, 404);
    return errorResponse(error, 500);
  }
}

export async function DELETE(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const blogId = Number(body?.blogId);
  if (!blogId) return errorResponse("blogId is required", 400);

  try {
    await unsaveBlog(auth.user.id, blogId);
    return successResponse({});
  } catch (error) {
    return errorResponse(error, 500);
  }
}