-- Private-testing communities; new communities require moderation.
CREATE TABLE IF NOT EXISTS communities (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE UNIQUE INDEX IF NOT EXISTS communities_active_name_unique ON communities(lower(name)) WHERE status <> 'rejected';
CREATE INDEX IF NOT EXISTS communities_status_created ON communities(status,created_at DESC);
CREATE TABLE IF NOT EXISTS community_members (
 community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('owner','member')),
 joined_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(community_id,user_id)
);
CREATE INDEX IF NOT EXISTS community_members_user ON community_members(user_id,joined_at DESC);
