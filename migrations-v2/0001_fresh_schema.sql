-- Fresh InfinityMetaVerse database schema.
-- This is a complete first migration for the new, empty D1 database.
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  public_id INTEGER UNIQUE,
  is_admin INTEGER NOT NULL DEFAULT 0,
  is_premium INTEGER NOT NULL DEFAULT 0,
  is_verified INTEGER NOT NULL DEFAULT 0,
  is_terminated INTEGER NOT NULL DEFAULT 0,
  terminated_at INTEGER,
  joined_at INTEGER,
  is_platform_account INTEGER NOT NULL DEFAULT 0,
  is_banned INTEGER NOT NULL DEFAULT 0,
  is_permanently_banned INTEGER NOT NULL DEFAULT 0,
  is_permanently_terminated INTEGER NOT NULL DEFAULT 0
);

CREATE TRIGGER users_assign_public_id
AFTER INSERT ON users
WHEN NEW.public_id IS NULL
BEGIN
  UPDATE users
  SET public_id = (SELECT COALESCE(MAX(public_id), 0) + 1 FROM users)
  WHERE id = NEW.id;
END;

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user_expires ON sessions(user_id, expires_at);

CREATE TABLE profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT,
  description TEXT NOT NULL DEFAULT '',
  avatar_color TEXT NOT NULL DEFAULT '#7657d9',
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  avatar_image TEXT,
  avatar_config TEXT NOT NULL DEFAULT '{}',
  social_links TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE games (
  id TEXT PRIMARY KEY,
  creator_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'adventure',
  thumbnail_url TEXT,
  launch_path TEXT,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private','unlisted')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX games_visibility_created ON games(visibility, created_at DESC);

CREATE TABLE friendships (
  requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  addressee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','blocked')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (requester_id, addressee_id),
  CHECK (requester_id <> addressee_id)
);

CREATE TABLE follows (
  follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (follower_id, followed_id),
  CHECK (follower_id <> followed_id)
);
CREATE INDEX follows_followed_created ON follows(followed_id, created_at DESC);
CREATE INDEX follows_follower_created ON follows(follower_id, created_at DESC);

CREATE TABLE avatar_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  item_type TEXT NOT NULL,
  asset_url TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  price TEXT NOT NULL DEFAULT '0' CHECK (length(price) BETWEEN 1 AND 47 AND price NOT GLOB '*[^0-9]*')
);

CREATE TABLE inventory (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES avatar_items(id) ON DELETE CASCADE,
  acquired_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE player_presence (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_seen INTEGER NOT NULL
);
CREATE INDEX player_presence_last_seen ON player_presence(last_seen);

CREATE TABLE username_history (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  username TEXT NOT NULL COLLATE NOCASE,
  changed_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, username)
);

CREATE TABLE username_reservations (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  reserved_until INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT 'permanent_termination',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE imv_wallets (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance TEXT NOT NULL DEFAULT '500' CHECK (
    length(balance) BETWEEN 1 AND 101 AND balance NOT GLOB '*[^0-9]*'
  ),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE avatar_body_unlocks (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  unlocked_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE moderation_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  target_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX moderation_logs_target_created ON moderation_logs(target_id, created_at DESC);

CREATE TABLE game_favourites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, game_id)
);
CREATE INDEX game_favourites_user_created ON game_favourites(user_id, created_at DESC);

CREATE TABLE game_play_sessions (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_ping INTEGER NOT NULL,
  progress_seconds INTEGER NOT NULL DEFAULT 0 CHECK (progress_seconds >= 0 AND progress_seconds < 60)
);

CREATE TABLE communities (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE UNIQUE INDEX communities_active_name_unique ON communities(lower(name)) WHERE status <> 'rejected';
CREATE INDEX communities_status_created ON communities(status, created_at DESC);

CREATE TABLE community_members (
  community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  joined_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (community_id, user_id)
);
CREATE INDEX community_members_user ON community_members(user_id, joined_at DESC);

-- Seed the standard starter catalog; player accounts and game data start empty.
INSERT INTO avatar_items (id, name, item_type, asset_url, price) VALUES
('catalog-classic-cap','Classic Cap','hat',NULL,'250'),
('catalog-star-crown','Star Crown','hat',NULL,'1200'),
('catalog-soft-bob','Soft Bob Hair','hair',NULL,'500'),
('catalog-long-hair','Long Flowing Hair','hair',NULL,'900'),
('catalog-blue-hoodie','Blue Hoodie','clothing',NULL,'750'),
('catalog-purple-jacket','Purple Jacket','clothing',NULL,'950'),
('catalog-round-glasses','Round Glasses','accessory',NULL,'300'),
('catalog-star-backpack','Star Backpack','accessory',NULL,'650');
