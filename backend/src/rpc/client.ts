import axios from "axios";

const RPC_URL = process.env.SOROBAN_RPC_URL ?? "https://soroban-testnet.stellar.org";
const HORIZON_URL = process.env.HORIZON_URL ?? "https://horizon-testnet.stellar.org";

export interface RawTransaction {
  hash: string;
  status: string;
  ledger: number;
  createdAt: string;
  envelopeXdr: string;
  resultXdr: string;
  resultMetaXdr: string;
}

export async function fetchTransaction(hash: string): Promise<RawTransaction> {
  const { data } = await axios.post(RPC_URL, {
    jsonrpc: "2.0",
    id: 1,
    method: "getTransaction",
    params: { hash },
  });
  if (data.error) throw new Error(`RPC error: ${data.error.message}`);
  return data.result as RawTransaction;
}

export async function fetchLedgerEntries(keys: string[]): Promise<unknown[]> {
  const { data } = await axios.post(RPC_URL, {
    jsonrpc: "2.0",
    id: 2,
    method: "getLedgerEntries",
    params: { keys },
  });
  if (data.error) throw new Error(`RPC error: ${data.error.message}`);
  return data.result.entries ?? [];
}

export async function fetchHorizonTx(hash: string): Promise<unknown> {
  const { data } = await axios.get(`${HORIZON_URL}/transactions/${hash}`);
  return data;
}
