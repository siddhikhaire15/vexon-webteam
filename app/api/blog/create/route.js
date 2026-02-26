import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { createBlog } from "@/lib/services/blogService";
import { resolveCategoryByIdOrSlug } from "@/lib/services/categoryService";
import {
  createNotification,
  createNotificationsForUsers,
  getActiveUserIds,
} from "@/lib/services/notificationService";

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizeStatus(value) {
  const normalized = String(value || "").trim().toLowerCase();
  return normalized === "published" ? "published" : "draft";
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

  const title = normalizeText(body?.title);
  const content = normalizeText(body?.content);
  const image = normalizeText(body?.image);
  const categoryId = body?.categoryId;
  const categoryText = normalizeText(body?.category);
  const status = normalizeStatus(body?.status);

  if (title.length < 3) return errorResponse("Title must be at least 3 characters", 422);
  if (content.length < 10) return errorResponse("Content must be at least 10 characters", 422);

  let categoryName = "";
  if (categoryId !== undefined && categoryId !== null && categoryId !== "") {
    const category = await resolveCategoryByIdOrSlug(String(categoryId));
    if (!category) return errorResponse("Invalid category", 422);
    categoryName = category.name;
  } else if (categoryText) {
    categoryName = categoryText;
  }

  try {
    const blog = await createBlog({
      title,
      content,
      image: image || undefined,
      category: categoryName || undefined,
      status,
      authorId: auth.user.id,
    });

    try {
      if (status === "published") {
        await createNotification({
          userId: auth.user.id,
          title: "Blog published",
          message: `Your blog "${blog.title}" is now published.`,
          type: "publish",
        });

        const audience = await getActiveUserIds({ excludeUserId: auth.user.id });
        if (audience.length) {
          await createNotificationsForUsers({
            userIds: audience,
            title: "New blog published",
            message: `${auth.user.name || "An author"} published "${blog.title}".`,
            type: "publish",
          });
        }
      } else {
        await createNotification({
          userId: auth.user.id,
          title: "Draft saved",
          message: `Your draft "${blog.title}" was saved.`,
          type: "system",
        });
      }
    } catch {
      // Notification failures should not block blog creation.
    }

    return successResponse({ blog }, 201);
  } catch (error) {
    return errorResponse(error, 500);
  }
}
