import { requireAuth } from "@/lib/auth";
import { z } from "zod";
import { getProfile, updateProfile } from "@/lib/services/userService";
import { successResponse, errorResponse } from "@/lib/api/response";

const imageFieldSchema = z.union([z.string().url(), z.string().startsWith("/")]);

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  image: imageFieldSchema.nullable().optional(),
  avatar: imageFieldSchema.nullable().optional(),
  bio: z.string().max(500).nullable().optional(),
});

export async function GET(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  try {
    const user = await getProfile(auth.user.id);
    return successResponse({ user });
  } catch (error) {
    return errorResponse(error, 500);
  }
}

export async function PUT(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  let body;
  try {
    body = await req.json();
    body = updateProfileSchema.parse(body);
  } catch (err) {
    if (err instanceof z.ZodError) return errorResponse({ message: "Validation error", issues: err.issues }, 422);
    return errorResponse("Invalid request body", 400);
  }

  try {
    const updated = await updateProfile(auth.user.id, {
      name: body.name,
      image: body.image,
      avatar: body.avatar,
      bio: body.bio,
    });
    return successResponse({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        image: updated.image,
        avatar: updated.avatar,
        bio: updated.bio,
      },
    });
  } catch (error) {
    return errorResponse(error, 500);
  }
}

