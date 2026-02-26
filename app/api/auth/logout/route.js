import { clearAuthCookie } from "@/lib/auth";
import { successResponse } from "@/lib/api/response";

export async function POST() {
  const res = successResponse({});
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  clearAuthCookie(res);
  return res;
}

