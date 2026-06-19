import { TraceResult, ExecutionStep } from "../tracer/decoder";

export interface FlameNode {
  name: string;
  value: number; // gas cost
  children: FlameNode[];
  contractId?: string;
}

export interface ProfileResult {
  totalGas: number;
  flamegraph: FlameNode;
  hotspots: Hotspot[];
}

export interface Hotspot {
  contractId: string;
  functionName: string;
  gasCost: number;
  callCount: number;
  sharePercent: number;
}

export function buildProfile(trace: TraceResult): ProfileResult {
  const stack: FlameNode[] = [];
  const root: FlameNode = { name: "root", value: 0, children: [] };
  stack.push(root);

  const callMap = new Map<string, { gasCost: number; callCount: number }>();

  for (const step of trace.steps) {
    const top = stack[stack.length - 1];

    if (step.kind === "call") {
      const node: FlameNode = {
        name: `${step.contractId?.slice(0, 8) ?? "?"}::${step.functionName ?? "?"}`,
        value: step.gasCost ?? 0,
        children: [],
        contractId: step.contractId,
      };
      top.children.push(node);
      stack.push(node);
    } else if (step.kind === "return") {
      const node = stack.pop()!;
      // Propagate cost upward
      if (stack.length > 0) stack[stack.length - 1].value += node.value;

      const key = node.name;
      const existing = callMap.get(key) ?? { gasCost: 0, callCount: 0 };
      callMap.set(key, { gasCost: existing.gasCost + node.value, callCount: existing.callCount + 1 });
    }
  }

  root.value = trace.totalGas;

  const hotspots: Hotspot[] = Array.from(callMap.entries())
    .map(([name, stats]) => {
      const [contractId, functionName] = name.split("::");
      return {
        contractId: contractId ?? name,
        functionName: functionName ?? name,
        gasCost: stats.gasCost,
        callCount: stats.callCount,
        sharePercent: trace.totalGas > 0 ? (stats.gasCost / trace.totalGas) * 100 : 0,
      };
    })
    .sort((a, b) => b.gasCost - a.gasCost)
    .slice(0, 10);

  return { totalGas: trace.totalGas, flamegraph: root, hotspots };
}
