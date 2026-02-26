import { getCurrentUser } from "@/lib/auth";
import { successResponse } from "@/lib/api/response";

export async function GET(req) {
  const user = await getCurrentUser(req);
  if (!user) {
    const res = successResponse({ user: null });
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return res;
  }

  const res = successResponse({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      image: user.image,
      avatar: user.avatar,
      bio: user.bio,
      status: user.status,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      passwordChangedAt: user.passwordChangedAt,
    },
  });
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  return res;
}

