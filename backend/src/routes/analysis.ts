import { Router } from "express";
import { getTrace } from "../tracer/service";
import { analyzeTrace } from "../analysis/engine";

export const analysisRouter = Router();

analysisRouter.get("/:hash", async (req, res) => {
  try {
    const trace = await getTrace(req.params.hash);
    const analysis = analyzeTrace(trace);
    res.json(analysis);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});
