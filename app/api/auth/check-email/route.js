import { z } from "zod";
import { successResponse, errorResponse } from "@/lib/api/response";
import { isEmailRegistered } from "@/lib/services/authService";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export async function POST(req) {
  let rawBody;
  try {
    rawBody = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message || "Validation error", 422);

  try {
    const exists = await isEmailRegistered(parsed.data.email);
    const res = successResponse({ exists });
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return res;
  } catch (error) {
    return errorResponse(error, 500);
  }
}
