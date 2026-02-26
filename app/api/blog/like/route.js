import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { likeBlog, unlikeBlog } from "@/lib/services/dashboardService";

function getBlogId(body) {
  const blogId = Number(body?.blogId);
  if (!blogId || Number.isNaN(blogId)) {
    throw new Error("blogId is required");
  }
  return blogId;
}

export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  let blogId;
  try {
    blogId = getBlogId(body);
  } catch (error) {
    return errorResponse(error.message, 400);
  }

  try {
    await likeBlog(auth.user.id, blogId);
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

  let blogId;
  try {
    blogId = getBlogId(body);
  } catch (error) {
    return errorResponse(error.message, 400);
  }

  try {
    await unlikeBlog(auth.user.id, blogId);
    return successResponse({});
  } catch (error) {
    return errorResponse(error, 500);
  }
}
