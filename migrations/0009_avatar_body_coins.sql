-- IMV Coins wallet and detailed avatar body unlock.
CREATE TABLE IF NOT EXISTS imv_wallets (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 500 CHECK (balance >= 0),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS avatar_body_unlocks (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  unlocked_at INTEGER NOT NULL DEFAULT (unixepoch())
);
