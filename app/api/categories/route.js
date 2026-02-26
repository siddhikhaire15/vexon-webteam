import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getCategories, createCustomCategory } from "@/lib/services/categoryService";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await getCategories();
    return successResponse({ items: categories });
  } catch (error) {
    return errorResponse(error, 500);
  }
}

function isCategoryManagerRole(role) {
  const normalized = String(role || "").toLowerCase();
  return normalized === "author" || normalized === "editor" || normalized === "admin";
}

export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;
  if (!isCategoryManagerRole(auth.user?.role)) return errorResponse("Forbidden", 403);

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const name = String(body?.name || "").trim();
  if (!name) return errorResponse("Category name is required", 422);
  if (name.length > 80) return errorResponse("Category name is too long", 422);

  try {
    const category = await createCustomCategory(name, auth.user.id);
    return successResponse({ category }, 201);
  } catch (error) {
    return errorResponse(error, 500);
  }
}
