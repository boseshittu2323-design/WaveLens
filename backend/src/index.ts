import "dotenv/config";
import express from "express";
import cors from "cors";
import { traceRouter } from "./routes/trace";
import { analysisRouter } from "./routes/analysis";
import { profileRouter } from "./routes/profile";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/trace", traceRouter);
app.use("/api/analysis", analysisRouter);
app.use("/api/profile", profileRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => console.log(`WaveLens backend on :${PORT}`));

export default app;
