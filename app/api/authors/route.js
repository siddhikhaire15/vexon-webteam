import { successResponse, errorResponse } from "@/lib/api/response";
import { getPublicAuthors } from "@/lib/services/authorService";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const limit = Number(searchParams.get("limit") || "200");
    const items = await getPublicAuthors({ q, limit });
    return successResponse({ items });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
