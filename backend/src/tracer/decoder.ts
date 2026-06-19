import { xdr } from "@stellar/stellar-sdk";

export type StepKind = "call" | "return" | "event" | "storage_read" | "storage_write" | "error";

export interface ExecutionStep {
  index: number;
  kind: StepKind;
  contractId?: string;
  functionName?: string;
  args?: unknown[];
  returnValue?: unknown;
  storageKey?: string;
  storageValue?: unknown;
  gasCost?: number;
  depth: number;
  error?: string;
}

export interface TraceResult {
  hash: string;
  success: boolean;
  ledger: number;
  steps: ExecutionStep[];
  events: SorobanEvent[];
  stateDiff: StateDiff[];
  totalGas: number;
}

export interface SorobanEvent {
  contractId: string;
  topics: unknown[];
  data: unknown;
}

export interface StateDiff {
  contractId: string;
  key: string;
  before: unknown;
  after: unknown;
}

function scValToJs(val: xdr.ScVal): unknown {
  try {
    switch (val.switch().name) {
      case "scvBool": return val.b();
      case "scvU32": return val.u32();
      case "scvI32": return val.i32();
      case "scvU64": return Number(val.u64().toString());
      case "scvI64": return Number(val.i64().toString());
      case "scvString": return val.str().toString();
      case "scvSymbol": return val.sym().toString();
      case "scvAddress": return val.address().toString();
      case "scvVoid": return null;
      case "scvMap": return Object.fromEntries(
        (val.map() ?? []).map((e) => [scValToJs(e.key()), scValToJs(e.val())])
      );
      case "scvVec": return (val.vec() ?? []).map(scValToJs);
      default: return val.toXDR("base64");
    }
  } catch {
    return val.toXDR("base64");
  }
}

export function decodeTrace(raw: {
  hash: string;
  ledger: number;
  envelopeXdr: string;
  resultXdr: string;
  resultMetaXdr: string;
  status: string;
}): TraceResult {
  const steps: ExecutionStep[] = [];
  const events: SorobanEvent[] = [];
  const stateDiff: StateDiff[] = [];
  let totalGas = 0;
  let stepIndex = 0;

  const meta = xdr.TransactionMeta.fromXDR(raw.resultMetaXdr, "base64");

  if (meta.switch() !== 3) {
    // Not a V3 meta — no Soroban diagnostic data
    return { hash: raw.hash, success: raw.status === "SUCCESS", ledger: raw.ledger, steps, events, stateDiff, totalGas };
  }

  const v3 = meta.v3();

  // Extract soroban meta (gas, events)
  const sorobanMeta = v3.sorobanMeta();
  if (sorobanMeta) {
    const resources = sorobanMeta.ext();
    if (resources.switch() === 1) {
      totalGas = Number(resources.v1().totalNonRefundableResourceFeeCharged()) +
                 Number(resources.v1().totalRefundableResourceFeeCharged());
    }

    for (const contractEvent of sorobanMeta.events()) {
      const body = contractEvent.body().v0();
      events.push({
        contractId: contractEvent.contractId()?.toString() ?? "unknown",
        topics: body.topics().map(scValToJs),
        data: scValToJs(body.data()),
      });
      steps.push({
        index: stepIndex++,
        kind: "event",
        contractId: contractEvent.contractId()?.toString(),
        args: body.topics().map(scValToJs),
        returnValue: scValToJs(body.data()),
        depth: 0,
      });
    }

    // Diagnostic events contain call/return frames
    for (const diagEvent of sorobanMeta.diagnosticEvents()) {
      if (!diagEvent.inSuccessfulContractCall()) continue;
      const ev = diagEvent.event();
      const body = ev.body().v0();
      const topics = body.topics().map(scValToJs) as string[];
      const kind = topics[0];

      if (kind === "fn_call") {
        steps.push({
          index: stepIndex++,
          kind: "call",
          contractId: topics[1] as string,
          functionName: topics[2] as string,
          args: [scValToJs(body.data())],
          depth: 0,
          gasCost: 0,
        });
      } else if (kind === "fn_return") {
        steps.push({
          index: stepIndex++,
          kind: "return",
          functionName: topics[1] as string,
          returnValue: scValToJs(body.data()),
          depth: 0,
        });
      } else if (kind === "error") {
        steps.push({
          index: stepIndex++,
          kind: "error",
          error: String(scValToJs(body.data())),
          depth: 0,
        });
      }
    }
  }

  // State diffs from ledger entry changes (txChangesBefore + txChangesAfter)
  const allChanges = [...v3.txChangesBefore(), ...v3.txChangesAfter()];
  for (const change of allChanges) {
    if (change.switch().name === "ledgerEntryUpdated") {
      const before = change.state();
      const after = change.updated();
      const data = after.data();
      if (data.switch().name === "contractData") {
        const cd = data.contractData();
        stateDiff.push({
          contractId: cd.contract().contractId().toString("hex"),
          key: scValToJs(cd.key()) as string,
          before: null,
          after: scValToJs(cd.val()),
        });
        steps.push({
          index: stepIndex++,
          kind: "storage_write",
          contractId: cd.contract().contractId().toString("hex"),
          storageKey: scValToJs(cd.key()) as string,
          storageValue: scValToJs(cd.val()),
          depth: 0,
        });
      }
    }
  }

  // Re-assign depth based on call/return nesting
  let depth = 0;
  for (const step of steps) {
    if (step.kind === "call") { step.depth = depth; depth++; }
    else if (step.kind === "return") { depth = Math.max(0, depth - 1); step.depth = depth; }
    else { step.depth = depth; }
  }

  return {
    hash: raw.hash,
    success: raw.status === "SUCCESS",
    ledger: raw.ledger,
    steps,
    events,
    stateDiff,
    totalGas,
  };
}
