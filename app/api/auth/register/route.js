import { registerSchema } from "@/lib/validation-auth";
import { registerUser } from "@/lib/services/authService";
import { successResponse, errorResponse } from "@/lib/api/response";
import {
  createNotification,
  createNotificationsForUsers,
  getAuthorWorkspaceUserIds,
} from "@/lib/services/notificationService";

export async function POST(req) {
  let rawBody;
  try {
    rawBody = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const parsed = registerSchema.safeParse(rawBody);
  if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message || "Validation error", 422);

  try {
    const { user } = await registerUser(parsed.data);

    try {
      await createNotification({
        userId: user.id,
        title: "Welcome to the platform",
        message: "Your account is ready. Start exploring your dashboard.",
        type: "system",
      });

      const authorIds = await getAuthorWorkspaceUserIds();
      if (authorIds.length) {
        await createNotificationsForUsers({
          userIds: authorIds,
          title: "New user registered",
          message: `${user.name} joined the platform.`,
          type: "account",
        });
      }
    } catch {
      // Registration should not fail when notification insert fails.
    }

    return successResponse({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    if (err?.message === "Email already in use") return errorResponse(err.message, 409);
    return errorResponse(err, 500);
  }
}

