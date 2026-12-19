-- Persist the player's saved avatar configuration for use on every device and public profile.
ALTER TABLE profiles ADD COLUMN avatar_config TEXT NOT NULL DEFAULT '{}';
