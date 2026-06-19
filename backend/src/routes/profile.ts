import { Router } from "express";
import { getTrace } from "../tracer/service";
import { buildProfile } from "../profiler/flamegraph";

export const profileRouter = Router();

profileRouter.get("/:hash", async (req, res) => {
  try {
    const trace = await getTrace(req.params.hash);
    const profile = buildProfile(trace);
    res.json(profile);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});
