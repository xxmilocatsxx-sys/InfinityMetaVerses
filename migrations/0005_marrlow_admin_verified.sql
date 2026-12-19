-- Add permanent, server-controlled verification and grant Marrlow both requested roles.
ALTER TABLE users ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0;
UPDATE users SET is_admin = 1, is_verified = 1 WHERE lower(username) = 'marrlow' AND is_terminated = 0;
