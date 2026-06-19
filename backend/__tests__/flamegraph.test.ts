import { buildProfile } from "../src/profiler/flamegraph";
import { TraceResult } from "../src/tracer/decoder";

const trace: TraceResult = {
  hash: "a".repeat(64),
  success: true,
  ledger: 1,
  totalGas: 1000,
  events: [],
  stateDiff: [],
  steps: [
    { index: 0, kind: "call", contractId: "CAAAA", functionName: "transfer", depth: 0, gasCost: 0 },
    { index: 1, kind: "call", contractId: "CBBBB", functionName: "balance_of", depth: 1, gasCost: 0 },
    { index: 2, kind: "return", functionName: "balance_of", depth: 1, gasCost: 400 },
    { index: 3, kind: "return", functionName: "transfer", depth: 0, gasCost: 600 },
  ],
};

describe("buildProfile", () => {
  it("returns totalGas from trace", () => {
    const p = buildProfile(trace);
    expect(p.totalGas).toBe(1000);
  });

  it("builds flamegraph root node", () => {
    const p = buildProfile(trace);
    expect(p.flamegraph.name).toBe("root");
    expect(p.flamegraph.children.length).toBeGreaterThan(0);
  });

  it("identifies hotspots", () => {
    const p = buildProfile(trace);
    expect(p.hotspots.length).toBeGreaterThan(0);
    expect(p.hotspots[0]).toHaveProperty("gasCost");
    expect(p.hotspots[0]).toHaveProperty("sharePercent");
  });
});
