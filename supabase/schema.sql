-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New Query)

CREATE TABLE trades (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol      TEXT NOT NULL,
  direction   TEXT NOT NULL CHECK (direction IN ('BUY', 'SELL')),
  entry_price DECIMAL(18,5) NOT NULL,
  sl          DECIMAL(18,5) NOT NULL,
  tp          DECIMAL(18,5) NOT NULL,
  lot_size    DECIMAL(10,2) NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'executed', 'failed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  executed_at TIMESTAMPTZ
);

-- Speeds up "find oldest pending trade for symbol" query
CREATE INDEX idx_trades_pending ON trades (symbol, status, created_at)
  WHERE status = 'pending';

-- Disable Row Level Security so the service key can read/write freely
-- (the API routes authenticate via EA_API_KEY, not Supabase RLS)
ALTER TABLE trades DISABLE ROW LEVEL SECURITY;
