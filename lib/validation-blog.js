import { z } from "zod";

export const blogCreateSchema = z.object({
  title: z.string().min(3).max(200),
  content: z.string().min(10),
  image: z.string().url().optional().or(z.literal("").transform(() => undefined)),
  category: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).optional(),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const blogUpdateSchema = blogCreateSchema.partial();

