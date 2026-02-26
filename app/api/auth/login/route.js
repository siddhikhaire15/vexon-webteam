import { loginSchema } from "@/lib/validation-auth";
import { setAuthCookie, setRoleCookie, setStatusCookie } from "@/lib/auth";
import { loginUser } from "@/lib/services/authService";
import { successResponse, errorResponse } from "@/lib/api/response";

export async function POST(req) {
  let rawBody;
  try {
    rawBody = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message || "Validation error", 422);

  try {
    const { user, token } = await loginUser(parsed.data);

    const res = successResponse({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    setAuthCookie(res, token);
    setRoleCookie(res, user.role);
    setStatusCookie(res, user.status);
    return res;
  } catch (err) {
    if (err?.message === "JWT_SECRET is not configured") return errorResponse(err.message, 500);
    if (err?.message === "Account is blocked") return errorResponse(err.message, 403);
    return errorResponse(err?.message || err, 401);
  }
}

