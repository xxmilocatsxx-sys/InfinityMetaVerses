-- Add server-controlled account badges.
ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0;

-- Roblox (public ID 2) is the first administrator account.
-- The test account Lol (public ID 1) remains a normal account.
UPDATE users SET is_admin = 1 WHERE public_id = 2 AND username = 'Roblox';
