-- Player directory presence. Apply this migration once to the InfinityMetaVerse D1 database.
CREATE TABLE IF NOT EXISTS player_presence (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS player_presence_last_seen ON player_presence(last_seen);
