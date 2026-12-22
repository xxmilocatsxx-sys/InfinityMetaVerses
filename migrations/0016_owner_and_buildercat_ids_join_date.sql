-- Reserve public player IDs for the owner and BuilderCat, and normalize their join dates.
-- Existing platform accounts move out of the way so public IDs remain unique.
UPDATE users SET public_id = -public_id WHERE public_id IN (1, 2, 3, 4);

UPDATE users SET public_id = 1, joined_at = 1796688000
WHERE lower(username) = 'marrlow';

UPDATE users SET public_id = 2, joined_at = 1796688000
WHERE lower(username) IN ('buildercat', 'lol');

UPDATE users SET public_id = 3
WHERE lower(username) = 'roblox';

UPDATE users SET public_id = 4
WHERE lower(username) = 'chatgpt';
