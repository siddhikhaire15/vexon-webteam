import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api/response";

function canAccessAuthorWorkspace(role) {
  const normalized = String(role || "").toLowerCase();
  return normalized === "author" || normalized === "editor" || normalized === "admin";
}

export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;
  if (!canAccessAuthorWorkspace(auth.user?.role)) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const q = String(searchParams.get("q") || "").trim();
  const statusFilter = String(searchParams.get("status") || "").trim().toLowerCase();
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || "100"), 1), 200);

  const where = {
    authorId: auth.user.id,
    ...(q
      ? {
          OR: [{ title: { contains: q } }, { content: { contains: q } }],
        }
      : {}),
    ...(statusFilter === "draft" || statusFilter === "published" ? { status: statusFilter } : {}),
  };

  try {
    const [items, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          createdAt: true,
          image: true,
        },
      }),
      prisma.blog.count({ where }),
    ]);

    return successResponse({ items, total });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
