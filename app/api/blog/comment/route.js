import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { prisma } from "@/lib/prisma";
import { addActivity } from "@/lib/services/dashboardService";
import { createBlogComment, deleteBlogComment, getBlogComments } from "@/lib/services/commentService";
import { createNotification } from "@/lib/services/notificationService";

function parseId(input) {
  const id = Number(input);
  if (!id || Number.isNaN(id)) return null;
  return id;
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const blogId = parseId(searchParams.get("blogId"));
  if (!blogId) return errorResponse("blogId is required", 400);

  try {
    const items = await getBlogComments(blogId);
    return successResponse({ items });
  } catch (error) {
    return errorResponse(error, 500);
  }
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

  const blogId = parseId(body?.blogId);
  const comment = String(body?.comment || "").trim();

  if (!blogId) return errorResponse("blogId is required", 400);
  if (!comment) return errorResponse("Comment is required", 400);
  if (comment.length > 1000) return errorResponse("Comment must be 1000 characters or less", 422);

  const blog = await prisma.blog.findUnique({
    where: { id: blogId },
    select: { id: true, title: true, authorId: true },
  });
  if (!blog) return errorResponse("Blog not found", 404);

  try {
    const item = await createBlogComment(blogId, auth.user.id, comment);
    await addActivity(auth.user.id, "blog commented");

    try {
      await createNotification({
        userId: auth.user.id,
        title: "Comment added",
        message: `Your comment was posted on "${blog.title}".`,
        type: "comment",
      });

      if (blog.authorId && blog.authorId !== auth.user.id) {
        await createNotification({
          userId: blog.authorId,
          title: "New comment on your blog",
          message: `"${blog.title}" received a new comment.`,
          type: "comment",
        });
      }
    } catch {
      // Notification errors should not block comments.
    }

    return successResponse({ item }, 201);
  } catch (error) {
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

  const commentId = parseId(body?.commentId);
  if (!commentId) return errorResponse("commentId is required", 400);

  try {
    const deleted = await deleteBlogComment(commentId, auth.user.id);
    if (!deleted) return errorResponse("Comment not found", 404);
    return successResponse({});
  } catch (error) {
    return errorResponse(error, 500);
  }
}
