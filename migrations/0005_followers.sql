-- One-way follower relationships. Friendships remain mutual and request-based.
CREATE TABLE IF NOT EXISTS follows (
  follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (follower_id, followed_id),
  CHECK (follower_id <> followed_id)
);
CREATE INDEX IF NOT EXISTS follows_followed_created ON follows(followed_id, created_at DESC);
CREATE INDEX IF NOT EXISTS follows_follower_created ON follows(follower_id, created_at DESC);
