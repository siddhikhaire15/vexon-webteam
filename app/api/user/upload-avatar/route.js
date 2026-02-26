import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/pjpeg"]);

export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  let formData;
  try {
    formData = await req.formData();
  } catch {
    return errorResponse("Invalid form data", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return errorResponse("JPG file is required", 400);
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return errorResponse("Only JPG files are allowed", 422);
  }

  if (file.size > MAX_UPLOAD_SIZE) {
    return errorResponse("File size must be 5MB or less", 413);
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const uploadDir = path.join(process.cwd(), "public", "uploads", "avatars");
    await mkdir(uploadDir, { recursive: true });

    const fileName = `${auth.user.id}-${Date.now()}-${randomUUID()}.jpg`;
    const absolutePath = path.join(uploadDir, fileName);
    await writeFile(absolutePath, bytes);

    return successResponse({
      url: `/uploads/avatars/${fileName}`,
    });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
