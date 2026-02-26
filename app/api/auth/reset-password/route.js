import { z } from "zod";
import { resetPassword } from "@/lib/services/authService";
import { successResponse, errorResponse } from "@/lib/api/response";

const resetPasswordPayloadSchema = z
  .object({
    token: z.string().min(10),
    newPassword: z.string().min(6).max(100).optional(),
    password: z.string().min(6).max(100).optional(),
  })
  .refine((v) => Boolean(v.newPassword || v.password), {
    message: "New password is required",
    path: ["newPassword"],
  });

export async function POST(req) {
  let rawBody;
  try {
    rawBody = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const parsed = resetPasswordPayloadSchema.safeParse(rawBody);
  if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message || "Validation error", 422);

  const token = parsed.data.token;
  const newPassword = parsed.data.newPassword || parsed.data.password;

  try {
    await resetPassword(token, newPassword);
    return successResponse({});
  } catch (error) {
    if (error?.message === "Invalid or expired token") return errorResponse(error.message, 400);
    return errorResponse(error, 500);
  }
}