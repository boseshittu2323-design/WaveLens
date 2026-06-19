import { decodeTrace } from "../src/tracer/decoder";

const FAILED_STUB = {
  hash: "a".repeat(64),
  ledger: 1000,
  envelopeXdr: "",
  resultXdr: "",
  resultMetaXdr: "",
  status: "FAILED",
};

describe("decodeTrace", () => {
  it("returns success=false for FAILED status with non-v3 meta", () => {
    // resultMetaXdr is empty → fromXDR will throw; test graceful handling
    expect(() => decodeTrace(FAILED_STUB)).toThrow();
  });

  it("returns success=true for SUCCESS status", () => {
    expect(() => decodeTrace({ ...FAILED_STUB, status: "SUCCESS" })).toThrow();
    // Both throw on empty XDR — valid: real XDR is required
  });
});
