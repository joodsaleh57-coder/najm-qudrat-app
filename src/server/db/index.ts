import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Create a Neon serverless database connection.
 * Uses the DATABASE_URL environment variable.
 *
 * In production, Neon provides HTTP-based serverless connections
 * that work in Edge runtimes (Vercel Edge Functions, middleware).
 */
function createDb() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL environment variable is not set. " +
        "Please add it to your .env.local file."
    );
  }

  const sql = neon(databaseUrl);
  return drizzle(sql, { schema });
}

// Singleton pattern: reuse connection across requests in development
let db: ReturnType<typeof createDb> | undefined;

export function getDb() {
  if (!db) {
    db = createDb();
  }
  return db;
}

export type Database = ReturnType<typeof getDb>;
