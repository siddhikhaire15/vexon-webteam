import { blogCreateSchema } from "@/lib/validation-blog";
import { ZodError } from "zod";
import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getPublishedBlogs, createBlog } from "@/lib/services/blogService";
import { getAllBlogs } from "@/lib/services/adminService";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "10");
    const q = searchParams.get("q") || "";
    const category = searchParams.get("category") || undefined;
    const sort = searchParams.get("sort") === "views" ? "views" : "recent";
    const includeAll = searchParams.get("includeAll") === "1";

    if (includeAll) {
      const auth = await requireAuth(req, "admin");
      if (!auth.authorized) return auth.response;
      const items = await getAllBlogs({ q });
      return successResponse({ items });
    }

    const data = await getPublishedBlogs({ page, limit, q, category, sort });
    return successResponse(data);
  } catch (error) {
    return errorResponse(error, 500);
  }
}

export async function POST(req) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  let body;
  try {
    body = await req.json();
    body = blogCreateSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse({ message: "Validation error", issues: err.issues }, 422);
    return errorResponse("Invalid request body", 400);
  }

  try {
    const blog = await createBlog({
      title: body.title,
      content: body.content,
      image: body.image,
      category: body.category,
      status: body.status,
      tags: body.tags?.join(",") || null,
      authorId: auth.user.id,
    });
    return successResponse({ blog });
  } catch (error) {
    return errorResponse(error, 500);
  }
}

