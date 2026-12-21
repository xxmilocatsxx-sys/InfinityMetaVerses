-- Track active gameplay heartbeats for server-authoritative InfBux rewards.
CREATE TABLE IF NOT EXISTS game_play_sessions (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_ping INTEGER NOT NULL,
  progress_seconds INTEGER NOT NULL DEFAULT 0 CHECK (progress_seconds >= 0 AND progress_seconds < 60)
);
