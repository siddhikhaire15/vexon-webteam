import { forgotPasswordSchema } from "@/lib/validation-auth";
import { ZodError } from "zod";
import { sendPasswordReset } from "@/lib/services/authService";
import { successResponse, errorResponse } from "@/lib/api/response";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
    body = forgotPasswordSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse({ message: "Validation error", issues: err.issues }, 422);
    return errorResponse("Invalid request body", 400);
  }

  const { email } = body;

  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000";
    const result = await sendPasswordReset(email, baseUrl.replace(/\/$/, ""));

    if (!result?.emailExists) {
      return successResponse({
        emailExists: false,
        message: "Email not found in database",
      });
    }

    return successResponse({
      emailExists: true,
      message: "Reset link sent",
    });
  } catch (error) {
    return errorResponse(error, 500);
  }
}

