-- Store InfBux as canonical decimal text so balances can exceed SQLite's
-- signed 64-bit INTEGER range without rounding or overflow.
CREATE TABLE imv_wallets_new (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance TEXT NOT NULL DEFAULT '500' CHECK (
    length(balance) BETWEEN 1 AND 101
    AND balance NOT GLOB '*[^0-9]*'
  ),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

INSERT INTO imv_wallets_new (user_id, balance, updated_at)
SELECT user_id, CAST(balance AS TEXT), updated_at
FROM imv_wallets;

DROP TABLE imv_wallets;
ALTER TABLE imv_wallets_new RENAME TO imv_wallets;
