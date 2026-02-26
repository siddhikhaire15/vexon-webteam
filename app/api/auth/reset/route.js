import { resetPasswordSchema } from "@/lib/validation-auth";
import { ZodError } from "zod";
import { resetPassword } from "@/lib/services/authService";
import { successResponse, errorResponse } from "@/lib/api/response";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
    body = resetPasswordSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse({ message: "Validation error", issues: err.issues }, 422);
    return errorResponse("Invalid request body", 400);
  }

  const { token, password } = body;

  try {
    await resetPassword(token, password);
    return successResponse({});
  } catch (error) {
    if (error?.message === "Invalid or expired token") return errorResponse(error.message, 400);
    return errorResponse(error, 500);
  }
}

