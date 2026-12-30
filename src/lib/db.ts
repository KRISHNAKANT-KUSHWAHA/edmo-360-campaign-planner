import { PrismaClient } from "@prisma/client";

const cache = globalThis as typeof globalThis & { db?: PrismaClient };
export const db = cache.db ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") cache.db = db;
