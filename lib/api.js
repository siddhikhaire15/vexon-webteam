import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function success(data, init) {
  return NextResponse.json({ success: true, data }, init);
}

export function fail(message, status = 400, extras) {
  return NextResponse.json(
    { success: false, error: message, ...extras },
    { status }
  );
}

export async function parseJsonBody(req, schema) {
  try {
    const json = await req.json();
    return schema.parse(json);
  } catch (err) {
    if (err instanceof ZodError) {
      return fail("Validation error", 422, {
        issues: err.issues,
      });
    }
    return fail("Invalid JSON body", 400);
  }
}

