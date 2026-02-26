import { prisma } from "@/lib/prisma";

export type CategoryItem = {
  id: number;
  name: string;
  slug: string;
};

const DEFAULT_CATEGORY_NAMES = [
  "Social Media",
  "Digital Marketing",
  "UI/UX",
  "Business",
  "Technology",
  "Travel",
  "Trends",
  "Startup",
  "News",
  "General",
];

const CATEGORY_ACTIVITY_PREFIX = "admin category:";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeCategoryName(input: string) {
  return input.trim().replace(/\s+/g, " ");
}

function parseCustomCategoryAction(action: string | null | undefined) {
  const value = String(action || "").trim();
  if (!value.toLowerCase().startsWith(CATEGORY_ACTIVITY_PREFIX)) return "";

  const name = value.slice(CATEGORY_ACTIVITY_PREFIX.length).trim();
  return normalizeCategoryName(name);
}

function hashString(input: string) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getDefaultCategoryId(name: string) {
  const idx = DEFAULT_CATEGORY_NAMES.findIndex((item) => item.toLowerCase() === name.toLowerCase());
  return idx >= 0 ? idx + 1 : null;
}

function getHashedCategoryId(name: string) {
  return 1000 + (hashString(name.toLowerCase()) % 900000);
}

export async function getCategories(): Promise<CategoryItem[]> {
  const [existing, customCategoryActions] = await Promise.all([
    prisma.blog.findMany({
      where: {
        category: {
          not: null,
        },
      },
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    }),
    prisma.activity.findMany({
      where: {
        action: {
          startsWith: CATEGORY_ACTIVITY_PREFIX,
        },
      },
      select: { action: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const names = new Set<string>();
  DEFAULT_CATEGORY_NAMES.forEach((name) => names.add(name));

  existing.forEach((row: { category: string | null }) => {
    if (!row.category) return;
    const normalized = normalizeCategoryName(row.category);
    if (!normalized) return;
    names.add(normalized);
  });

  customCategoryActions.forEach((row: { action: string }) => {
    const normalized = parseCustomCategoryAction(row.action);
    if (!normalized) return;
    names.add(normalized);
  });

  const usedIds = new Set<number>();
  const categories: CategoryItem[] = Array.from(names).map((name) => {
    const defaultId = getDefaultCategoryId(name);
    let id = defaultId ?? getHashedCategoryId(name);
    while (usedIds.has(id)) id += 1;
    usedIds.add(id);

    return {
      id,
      name,
      slug: slugify(name),
    };
  });

  return categories.sort((a, b) => a.id - b.id);
}

export async function createCustomCategory(name: string, userId: number): Promise<CategoryItem> {
  const normalized = normalizeCategoryName(String(name || ""));
  if (!normalized) {
    throw new Error("Category name is required");
  }

  const categories = await getCategories();
  const existing = categories.find((item) => item.name.toLowerCase() === normalized.toLowerCase());
  if (existing) {
    return existing;
  }

  await prisma.activity.create({
    data: {
      userId,
      action: `${CATEGORY_ACTIVITY_PREFIX}${normalized}`,
    },
  });

  const updated = await getCategories();
  const created = updated.find((item) => item.name.toLowerCase() === normalized.toLowerCase());
  if (!created) {
    throw new Error("Failed to create category");
  }

  return created;
}

export async function resolveCategoryByIdOrSlug(raw: string): Promise<CategoryItem | null> {
  const value = String(raw || "").trim();
  if (!value) return null;

  const categories = await getCategories();
  const num = Number(value);
  if (!Number.isNaN(num)) {
    return categories.find((item) => item.id === num) || null;
  }

  const normalized = value.toLowerCase();
  return (
    categories.find((item) => item.slug.toLowerCase() === normalized) ||
    categories.find((item) => item.name.toLowerCase() === normalized) ||
    null
  );
}
