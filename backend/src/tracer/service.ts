import { fetchTransaction } from "../rpc/client";
import { decodeTrace, TraceResult } from "./decoder";
import { db } from "../db/client";

export async function getTrace(hash: string): Promise<TraceResult> {
  // Check cache first
  const cached = await db.query<{ trace_data: TraceResult }>(
    "SELECT trace_data FROM traces WHERE hash = $1",
    [hash]
  );
  if (cached.rows.length > 0) return cached.rows[0].trace_data;

  const raw = await fetchTransaction(hash);
  const trace = decodeTrace(raw);

  await db.query(
    `INSERT INTO traces (hash, ledger, success, trace_data, created_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (hash) DO NOTHING`,
    [hash, trace.ledger, trace.success, JSON.stringify(trace)]
  );

  return trace;
}
