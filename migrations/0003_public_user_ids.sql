-- Assign stable, public numeric IDs without changing existing internal user IDs.
ALTER TABLE users ADD COLUMN public_id INTEGER;

UPDATE users
SET public_id = (
  SELECT COUNT(*)
  FROM users AS earlier
  WHERE earlier.rowid <= users.rowid
);

CREATE UNIQUE INDEX IF NOT EXISTS users_public_id_unique ON users(public_id);

CREATE TRIGGER IF NOT EXISTS users_assign_public_id
AFTER INSERT ON users
WHEN NEW.public_id IS NULL
BEGIN
  UPDATE users
  SET public_id = (SELECT COALESCE(MAX(public_id), 0) + 1 FROM users)
  WHERE id = NEW.id;
END;
