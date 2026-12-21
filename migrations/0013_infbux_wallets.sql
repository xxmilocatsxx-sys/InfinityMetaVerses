-- Persistent InfBux wallet balances for every player.
CREATE TABLE IF NOT EXISTS imv_wallets (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 500 CHECK (balance >= 0),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
