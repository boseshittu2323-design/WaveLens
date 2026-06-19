import { Pool } from "pg";

export const db = new Pool({
  connectionString: process.env.DATABASE_URL ?? "postgresql://wavelens:wavelens@localhost:5432/wavelens",
  max: 10,
});
