import { Router } from "express";
import { z } from "zod";
import { getTrace } from "../tracer/service";

export const traceRouter = Router();

const HashSchema = z.string().regex(/^[a-fA-F0-9]{64}$/, "Invalid transaction hash");

traceRouter.get("/:hash", async (req, res) => {
  const result = HashSchema.safeParse(req.params.hash);
  if (!result.success) return res.status(400).json({ error: "Invalid hash format" });

  try {
    const trace = await getTrace(result.data);
    res.json(trace);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: message });
  }
});

traceRouter.get("/", async (req, res) => {
  const { db } = await import("../db/client");
  const limit = Math.min(Number(req.query.limit ?? 20), 100);
  const offset = Number(req.query.offset ?? 0);
  const { rows } = await db.query(
    "SELECT hash, ledger, success, created_at FROM traces ORDER BY created_at DESC LIMIT $1 OFFSET $2",
    [limit, offset]
  );
  res.json(rows);
});
