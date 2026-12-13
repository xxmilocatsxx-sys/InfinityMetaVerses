# InfinityMetaVerse

An independent virtual-world platform prototype. InfinityMetaVerse is not affiliated with Roblox and uses original code, names, and assets.

## Current platform foundation
- Responsive discovery homepage with search and category filters.
- Existing Cloudflare Worker account API integration (registration, sign-in, session check).
- First playable Three.js 3D experience: **Starfall Islands**.
- Keyboard and touch movement, jumping, camera look controls, floating islands, and a portal.
- Initial D1 schema migration for profiles, public games, friendships, avatar items, and inventories.
- Worker API routes for public game discovery, authenticated game publishing, profile read/update, and friend requests/acceptance.

## Repository
- `index.html`, `style.css`, `app.js` — platform homepage.
- `auth.js` — account modal and API client.
- `api/worker.js` — Cloudflare Worker API.
- `play.html`, `play.css`, `play.js` — playable 3D world.
- `migrations/0001_platform.sql` — additive D1 tables for platform features.
- `wrangler.jsonc` — API Worker and D1 binding.
- `wrangler-site.jsonc` — static site Worker assets.

## API routes
- `GET /api/games` — list public experiences.
- `POST /api/games` — publish an experience (signed-in users).
- `GET /api/profile` and `PUT /api/profile` — read/update the signed-in profile.
- `GET /api/friends` — list friend connections and pending requests.
- `POST /api/friends/request` — send a friend request by username.
- `POST /api/friends/accept` — accept a pending request.

## D1 migration
The migration is additive and assumes the existing `users` and `sessions` tables are already present. Apply `migrations/0001_platform.sql` to the `infinitymetaverse-db` D1 database before using the new profile, game publishing, or friends API routes. Existing user and session tables are not replaced.

## Deployment
The website files are served by the existing static-assets Worker. The API is deployed separately using `wrangler.jsonc`. Deploy the site and API using their existing Cloudflare projects/configurations; do not replace the D1 database or existing user/session tables.

## Roadmap
1. Platform foundation and first playable world.
2. Persistent profiles and avatar customization.
3. Creator uploads and published game pages.
4. Multiplayer rooms and real-time presence.
5. Moderation, reporting, privacy, and age-appropriate safety controls.
