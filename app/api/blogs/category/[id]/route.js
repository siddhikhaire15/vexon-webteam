import { successResponse, errorResponse } from "@/lib/api/response";
import { resolveCategoryByIdOrSlug } from "@/lib/services/categoryService";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const routeParams = await params;
  const rawId = String(routeParams?.id || "").trim();
  if (!rawId) return errorResponse("Category id is required", 400);

  try {
    const category = await resolveCategoryByIdOrSlug(rawId);
    if (!category) return successResponse({ category: null, items: [] });

    const blogs = await prisma.blog.findMany({
      where: {
        status: "published",
        category: category.name,
      },
      orderBy: { createdAt: "desc" },
      include: {
        author: {
          select: { id: true, name: true },
        },
      },
    });

    const items = blogs.map((blog) => ({
      id: blog.id,
      title: blog.title,
      content: blog.content,
      image: blog.image,
      img: blog.image || "blog1-image1.png",
      category: blog.category || "General",
      author: blog.author?.name || "Admin",
      status: blog.status,
      createdAt: blog.createdAt,
      date: blog.createdAt.toISOString().split("T")[0],
    }));

    return successResponse({
      category,
      items,
    });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
