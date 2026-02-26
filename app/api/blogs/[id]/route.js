import { blogUpdateSchema } from "@/lib/validation-blog";
import { ZodError } from "zod";
import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";
import { getBlogById, updateBlog, deleteBlog, incrementViews } from "@/lib/services/blogService";

export async function GET(_req, { params }) {
  const routeParams = await params;
  const id = Number(routeParams?.id);
  if (Number.isNaN(id)) return errorResponse("Invalid id", 400);

  try {
    const blog = await getBlogById(id);
    if (!blog) return errorResponse("Not found", 404);
    // increment views asynchronously (best-effort)
    incrementViews(id).catch(() => {});
    return successResponse(blog);
  } catch (error) {
    return errorResponse(error, 500);
  }
}

export async function PUT(req, { params }) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  const routeParams = await params;
  const id = Number(routeParams?.id);
  if (Number.isNaN(id)) return errorResponse("Invalid id", 400);

  let body;
  try {
    body = await req.json();
    body = blogUpdateSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse({ message: "Validation error", issues: err.issues }, 422);
    return errorResponse("Invalid request body", 400);
  }

  try {
    const updated = await updateBlog(id, {
      title: body.title,
      content: body.content,
      image: body.image,
      category: body.category,
      tags: body.tags ? body.tags.join(",") : undefined,
      status: body.status,
    });
    return successResponse(updated);
  } catch (error) {
    if (error?.code === "P2025") return errorResponse("Not found", 404);
    return errorResponse(error, 500);
  }
}

export async function PATCH(req, { params }) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  const routeParams = await params;
  const id = Number(routeParams?.id);
  if (Number.isNaN(id)) return errorResponse("Invalid id", 400);

  let body;
  try {
    body = await req.json();
    body = blogUpdateSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) return errorResponse({ message: "Validation error", issues: err.issues }, 422);
    return errorResponse("Invalid request body", 400);
  }

  try {
    const updated = await updateBlog(id, {
      title: body.title,
      content: body.content,
      image: body.image,
      category: body.category,
      tags: body.tags ? body.tags.join(",") : undefined,
      status: body.status,
    });
    return successResponse(updated);
  } catch (error) {
    if (error?.code === "P2025") return errorResponse("Not found", 404);
    return errorResponse(error, 500);
  }
}

export async function DELETE(req, { params }) {
  const auth = await requireAuth(req, "admin");
  if (!auth.authorized) return auth.response;

  const routeParams = await params;
  const id = Number(routeParams?.id);
  if (Number.isNaN(id)) return errorResponse("Invalid id", 400);

  try {
    await deleteBlog(id);
    return successResponse({});
  } catch (error) {
    if (error?.code === "P2025") return errorResponse("Not found", 404);
    return errorResponse(error, 500);
  }
}

