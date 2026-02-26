import { changePasswordSchema } from "@/lib/validation-auth";
import { ZodError } from "zod";
import { requireAuth } from "@/lib/auth";
import { changePassword } from "@/lib/services/userService";
import { successResponse, errorResponse } from "@/lib/api/response";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
    body = changePasswordSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse({ message: "Validation error", issues: err.issues }, 422);
    return errorResponse("Invalid request body", 400);
  }

  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  try {
    await changePassword(auth.user.id, body.currentPassword, body.newPassword);
    return successResponse({});
  } catch (err) {
    if (err?.message === "User not found") return errorResponse(err.message, 404);
    if (err?.message === "Current password is incorrect") return errorResponse(err.message, 400);
    return errorResponse(err, 500);
  }
}

