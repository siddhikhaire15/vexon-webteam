import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const globalForPrisma = global;
const rawConnectionString = process.env.DATABASE_URL;

if (!rawConnectionString) {
  throw new Error("DATABASE_URL is not configured");
}

function normalizeConnectionString(url) {
  // Prisma MariaDB adapter expects mariadb:// while many setups still use mysql://
  if (url.startsWith("mysql://")) {
    return `mariadb://${url.slice("mysql://".length)}`;
  }
  return url;
}

const connectionString = normalizeConnectionString(rawConnectionString);
const adapter = new PrismaMariaDb(connectionString);

export const prisma =
  globalForPrisma.prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production")
  globalForPrisma.prisma = prisma;
