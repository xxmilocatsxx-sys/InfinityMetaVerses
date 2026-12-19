-- Username history, verification, account termination and account join dates.
ALTER TABLE users ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN is_terminated INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN terminated_at INTEGER;
ALTER TABLE users ADD COLUMN joined_at INTEGER;
ALTER TABLE users ADD COLUMN is_platform_account INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS username_history (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  changed_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, username)
);

CREATE TABLE IF NOT EXISTS username_reservations (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  reserved_until INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT 'permanent_termination',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Preserve the requested historical account name before renaming the test account.
INSERT OR IGNORE INTO username_history (user_id, username)
SELECT id, username FROM users WHERE lower(username) = 'lol';

UPDATE users
SET username = 'BuilderGirl',
    email = 'buildergirl@accounts.infinitymetaverse.invalid'
WHERE lower(username) = 'lol';

-- The original Roblox account keeps its requested 9 December 2026 join date.
-- Existing test account is labelled "Test Account" in the profile UI.
UPDATE users
SET joined_at = CASE
  WHEN public_id = 2 THEN CAST(strftime('%s', '2026-12-09 00:00:00') AS INTEGER)
  ELSE unixepoch()
END
WHERE joined_at IS NULL;

-- Mark the platform-created ChatGPT account, if it already exists.
UPDATE users SET is_platform_account = 1 WHERE lower(username) = 'chatgpt';

-- BuilderGirl follows all current accounts, but no other account's username is changed.
INSERT OR IGNORE INTO follows (follower_id, followed_id)
SELECT builder.id, other.id
FROM users AS builder
JOIN users AS other ON other.id <> builder.id
WHERE lower(builder.username) = 'buildergirl'
  AND builder.is_terminated = 0
  AND other.is_terminated = 0;

-- Grant verification only if BuilderGirl already has at least one follower.
UPDATE users
SET is_verified = 1
WHERE lower(username) = 'buildergirl'
  AND EXISTS (SELECT 1 FROM follows WHERE followed_id = users.id);
