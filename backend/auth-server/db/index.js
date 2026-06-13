import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });

// Test database connection
export async function connectDB() {
  try {
    const result = await pool.query("SELECT NOW()");
    console.log("✓ PostgreSQL connected at", result.rows[0].now);
  } catch (error) {
    console.error("✗ PostgreSQL connection failed:", error.message);
    process.exit(1);
  }
}
