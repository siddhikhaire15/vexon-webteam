import { NextResponse } from "next/server";

export function successResponse(data, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(error, status = 500) {
  const msg = typeof error === "string" ? error : error?.message || "Server error";
  return NextResponse.json({ success: false, error: msg }, { status });
}
