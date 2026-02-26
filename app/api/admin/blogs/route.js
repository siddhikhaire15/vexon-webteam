import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const q = String(searchParams.get("q") || "").trim();

    const where = q
      ? {
          OR: [
            { title: { contains: q } },
            { content: { contains: q } },
            { category: { contains: q } },
          ],
        }
      : undefined;

    const blogs = await prisma.blog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    const items = blogs.map((blog) => ({
      id: blog.id,
      title: blog.title,
      category: blog.category,
      status: blog.status,
      tags: blog.tags,
      createdAt: blog.createdAt,
      updatedAt: blog.updatedAt,
      author: blog.author?.name || "Unknown",
      authorId: blog.authorId || null,
    }));

    return successResponse({ items });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
