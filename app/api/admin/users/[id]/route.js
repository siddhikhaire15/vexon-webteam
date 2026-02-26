import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { blockUser, deleteUser, updateUserRole } from "@/lib/services/adminService";
import { prisma } from "@/lib/prisma";

export async function PATCH(req, { params }) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  const routeParams = await params;
  const id = Number(routeParams?.id);
  if (Number.isNaN(id)) return errorResponse("Invalid id", 400);

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const { blocked, role } = body || {};

  try {
    if (typeof role === "string") {
      const normalizedRole = role.trim().toLowerCase();
      if (!["user", "author"].includes(normalizedRole)) {
        return errorResponse("`role` must be `user` or `author`", 400);
      }

      const target = await prisma.user.findUnique({
        where: { id },
        select: { id: true, role: true },
      });

      if (!target) return errorResponse("User not found", 404);
      if (String(target.role || "").toLowerCase() === "admin") {
        return errorResponse("Admin role cannot be changed", 403);
      }

      const updatedRole = await updateUserRole(id, normalizedRole);
      return successResponse({ user: updatedRole });
    }

    if (typeof blocked !== "boolean") return errorResponse("`blocked` must be boolean", 400);

    const updated = await blockUser(id, blocked);
    return successResponse({ user: updated });
  } catch (error) {
    if (error?.code === "P2025") return errorResponse("User not found", 404);
    return errorResponse(error, 500);
  }
}

export async function DELETE(req, { params }) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  const routeParams = await params;
  const id = Number(routeParams?.id);
  if (Number.isNaN(id)) return errorResponse("Invalid id", 400);

  try {
    await deleteUser(id);
    return successResponse({});
  } catch (error) {
    if (error?.code === "P2025") return errorResponse("User not found", 404);
    return errorResponse(error, 500);
  }
}

