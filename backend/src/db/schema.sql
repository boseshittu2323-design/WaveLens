CREATE TABLE IF NOT EXISTS traces (
  hash        TEXT PRIMARY KEY,
  ledger      BIGINT NOT NULL,
  success     BOOLEAN NOT NULL,
  trace_data  JSONB NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS traces_ledger_idx ON traces (ledger);
CREATE INDEX IF NOT EXISTS traces_success_idx ON traces (success);
CREATE INDEX IF NOT EXISTS traces_created_at_idx ON traces (created_at DESC);

-- Full-text search over contract IDs / function names inside trace_data
CREATE INDEX IF NOT EXISTS traces_data_gin ON traces USING GIN (trace_data);
