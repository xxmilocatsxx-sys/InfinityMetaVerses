-- Preserve permanently terminated accounts as anonymized relationship tombstones for 30 days.
ALTER TABLE users ADD COLUMN is_permanently_terminated INTEGER NOT NULL DEFAULT 0;
