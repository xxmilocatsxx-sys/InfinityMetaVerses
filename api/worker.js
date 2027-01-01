const ALLOWED_ORIGINS = new Set([
  "https://infinitymetaverse.xxmilocatsxx.workers.dev",
  "https://rodaxi.rodaxi.workers.dev",
  "https://infinitymetaverse.pages.dev",
  "https://infinitymetaverses.pages.dev"
]);

function isAllowedOrigin(origin) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.origin !== origin) return false;
    return ALLOWED_ORIGINS.has(origin) ||
      /^rodaxi(?:-[a-z0-9-]+)?\\.rodaxi\\.workers\\.dev$/i.test(url.hostname) ||
      /^infinitymetaverse(?:-[a-z0-9-]+)?\.xxmilocatsxx\.workers\.dev$/i.test(url.hostname) ||
      /^(?:[a-z0-9-]+\.)*infinitymetaverse(?:s)?\.pages\.dev$/i.test(url.hostname) ||
      /^infinitymetaverse(?:s)?-[a-z0-9-]+\.pages\.dev$/i.test(url.hostname);
  } catch {
    return false;
  }
}
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const PBKDF2_ITERATIONS = 100000;

const BLOCKED_LANGUAGE = new Set([
  "arse", "ass", "asshole", "bastard", "bitch", "bullshit", "crap",
  "cunt", "damn", "dick", "douche", "fag", "faggot", "fuck", "fucker",
  "fucking", "motherfucker", "nigger", "nigga", "penis", "piss", "porn",
  "pussy", "rape", "retard", "shit", "slut", "twat", "whore",
  "anal", "blowjob", "cock", "cum", "hentai", "jerkoff", "nude",
  "orgasm", "sex", "sexual", "tits", "vagina", "vulva"
]);

function containsBlockedLanguage(value) {
  const normalized = String(value || "").normalize("NFKD").toLowerCase()
    .replace(/[013457@$]/g, char => ({ "0":"o", "1":"i", "3":"e", "4":"a", "5":"s", "7":"t", "@":"a", "$":"s" })[char])
    .replace(/[^a-z0-9\s]/g, "");
  const words = normalized.split(/\s+/).filter(Boolean);
  return words.some(word => BLOCKED_LANGUAGE.has(word));
}

// Reserve official platform identities, including numeric and separator variants.
function containsReservedPlatformName(value) {
  const normalized = String(value || "").normalize("NFKD").toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/[0-9]+$/g, "")
    .replace(/[013457@$]/g, char => ({ "0":"o", "1":"i", "3":"e", "4":"a", "5":"s", "7":"t", "@":"a", "$":"s" })[char]);
  return normalized === "roblox" || normalized === "infinitymetaverse";
}

async function sanitizeInappropriateUsername(env, user) {
  if (!user || (!containsBlockedLanguage(user.username) && !containsReservedPlatformName(user.username))) return user;
  const publicId = Number(user.public_id);
  if (!Number.isSafeInteger(publicId) || publicId < 0) return user;
  const replacement = "InfinityMetaVerse_User_" + publicId;
  const oldUsername = String(user.username);
  await env.DB.prepare("INSERT OR IGNORE INTO username_history (user_id, username) VALUES (?, ?)").bind(user.id, oldUsername).run();
  const email = replacement.toLowerCase() + "@accounts.infinitymetaverse.invalid";
  // Automatic moderation resets follow the normal username-change rules:
  // preserve account data, record the old name, and remove verification.
  await env.DB.prepare("UPDATE users SET username = ?, email = ?, is_verified = 0 WHERE id = ?").bind(replacement, email, user.id).run();
  await env.DB.prepare("UPDATE profiles SET display_name = NULL WHERE user_id = ? AND lower(display_name) = lower(?)").bind(user.id, oldUsername).run();
  user.username = replacement;
  user.email = email;
  return user;
}

const CHATGPT_AVATAR_CONFIG = JSON.stringify({
  bodyStyle: "woman",
  skinColor: "#f2c6a0",
  shirtColor: "#9b72df",
  pantsColor: "#7b4bc4",
  pantsStyle: "shorts",
  hairStyle: "catgirl-long",
  hairColor: "#7b4bc4",
  accessory: "none",
  bodyDetail: "classic"
});

async function protectMarrlowAvatar(request, env, player) {
  if (!player || String(player.username || "").toLowerCase() !== "marrlow") return player;
  const viewer = await currentUser(request, env);
  if (!viewer || String(viewer.username || "").toLowerCase() !== "marrlow") {
    player.avatar_config = "{}";
    player.avatar_private = 1;
  } else {
    player.avatar_private = 0;
  }
  return player;
}

function applyPlatformAvatar(player) {
  if (player && String(player.username || "").toLowerCase() === "chatgpt") {
    player.avatar_config = JSON.parse(CHATGPT_AVATAR_CONFIG);
  }
  return player;
}

async function attachTestingBadges(env, player, userId) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_testing_badges (user_id TEXT NOT NULL, badge_key TEXT NOT NULL CHECK (badge_key IN ('roblox_plus', 'forever_premium')), granted_at INTEGER NOT NULL, granted_by TEXT NOT NULL, PRIMARY KEY (user_id, badge_key))").run();
  const result = await env.DB.prepare("SELECT badge_key, granted_at FROM user_testing_badges WHERE user_id = ?").bind(userId).all();
  player.is_roblox_plus = 0;
  player.is_forever_premium = 0;
  player.badge_received_dates = player.badge_received_dates || {};
  for (const row of result.results || []) {
    if (row.badge_key === "roblox_plus") player.is_roblox_plus = 1;
    if (row.badge_key === "forever_premium") player.is_forever_premium = 1;
    player.badge_received_dates[row.badge_key] = row.granted_at;
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

function cors(origin) {
  if (!isAllowedOrigin(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function hex(bytes) {
  return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}

function randomHex(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return hex(bytes);
}
const MAX_INFBux_AMOUNT = 10n ** 46n;
const MAX_INFBux_BALANCE = 10n ** 100n;

function parseInfBuxAmount(value) {
  const raw = typeof value === "string" ? value.trim() :
    (typeof value === "number" && Number.isSafeInteger(value) ? String(value) : "");
  if (!/^\d{1,47}$/.test(raw)) return null;
  try {
    const amount = BigInt(raw);
    return amount >= 0n && amount <= MAX_INFBux_AMOUNT ? amount : null;
  } catch {
    return null;
  }
}

const JOINED_ACHIEVEMENT_EPOCH = 1767225600; // 2026-01-01 00:00:00 UTC
async function ensureProfileStatusColumn(env) {
  const columns = await env.DB.prepare("PRAGMA table_info(profiles)").all();
  if (!(columns.results || []).some(column => column.name === "status")) {
    await env.DB.prepare("ALTER TABLE profiles ADD COLUMN status TEXT NOT NULL DEFAULT ''").run();
  }
}

const MOON_STATUSES = [
  "A little moonlight can make an ordinary day feel special. 🌙",
  "Sending kindness across the InfinityMetaVerse! ✨",
  "Hope your day is calm, bright, and full of good moments. ☁️",
  "Keep being kind. The world needs more of it. 💙",
  "A friendly hello from the Moon! 🌙",
  "Small steps still take you somewhere wonderful. ⭐",
  "Wishing everyone a peaceful and happy day! 🌼",
  "Remember to take a break and enjoy the little things. 🍃",
  "Good vibes are travelling through the galaxy today! 🚀",
  "Be kind, stay curious, and keep creating. ✨",
  "The stars look brighter when we help each other. 🌟",
  "Hope you find something to smile about today. 😊"
];
const MOON_BIOS = [
  "A friendly automated guest of InfinityMetaVerse. I share kind messages, positive thoughts, and a little moonlight. 🌙",
  "Hello, players! I'm Moon_Guest, a platform-managed account here to spread kindness and cheerful vibes. ✨",
  "Just a friendly Moon visitor. Be respectful, help others, and enjoy creating things together. 💙",
  "A little corner of the galaxy for positivity, creativity, and friendly community moments. 🌌",
  "Moon_Guest is an automated community account. Wishing everyone a safe, fun, and welcoming time! 🌙",
  "Here to share gentle reminders: be kind, stay curious, and make today a good one. ⭐",
  "A friendly platform guest orbiting InfinityMetaVerse and cheering on its creative community. 🚀",
  "Sending positive thoughts to everyone exploring, building, and making friends. 🌼",
  "A calm little presence in the community. Let's make InfinityMetaVerse welcoming for everyone. ☁️",
  "Automated guest account sharing friendly updates every few hours. Have a lovely day! 💫",
  "The Moon says: respect each other, enjoy the games, and keep your creativity shining. 🌙",
  "A friendly hello from Moon_Guest. Hope your next adventure is a great one! 🌟"
];

async function ensureMoonAccount(env) {
  await ensureProfileStatusColumn(env);
  let moon = await env.DB.prepare(
    "SELECT id, is_platform_account FROM users WHERE lower(username) = 'moon' AND is_terminated = 0 LIMIT 1"
  ).first();

  if (!moon) {
    const reservation = await env.DB.prepare(
      "SELECT username FROM username_reservations WHERE lower(username) = 'moon' AND reserved_until > ? LIMIT 1"
    ).bind(Math.floor(Date.now() / 1000)).first();
    if (reservation) return null;

    const moonId = randomHex(16);
    const salt = randomHex(16);
    const unusablePasswordHash = salt + "$" + await passwordHash(randomHex(48), salt);
    try {
      await env.DB.prepare(
        "INSERT INTO users (id, username, email, password_hash, joined_at, is_platform_account) VALUES (?, 'Moon', 'moon@accounts.infinitymetaverse.invalid', ?, ?, 1)"
      ).bind(moonId, unusablePasswordHash, JOINED_ACHIEVEMENT_EPOCH).run();
    } catch {}
    moon = await env.DB.prepare(
      "SELECT id, is_platform_account FROM users WHERE lower(username) = 'moon' AND is_terminated = 0 LIMIT 1"
    ).first();
  }

  // Never take over a player-owned account that already uses this username.
  if (!moon || Number(moon.is_platform_account) !== 1) return null;

  await env.DB.prepare(
    "INSERT OR IGNORE INTO profiles (user_id, display_name, description, status, avatar_color) VALUES (?, 'Moon_Guest', ?, ?, '#8b83e6')"
  ).bind(moon.id, MOON_BIOS[0], MOON_STATUSES[0]).run();
  await env.DB.prepare(
    "UPDATE profiles SET display_name = 'Moon_Guest' WHERE user_id = ?"
  ).bind(moon.id).run();

  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS moon_profile_rotation (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, last_rotated_at INTEGER NOT NULL, rotation_index INTEGER NOT NULL DEFAULT 0, is_online INTEGER NOT NULL DEFAULT 1)"
  ).run();
  // Upgrade the table created by the first Moon rotation version.
  try {
    await env.DB.prepare("ALTER TABLE moon_profile_rotation ADD COLUMN is_online INTEGER NOT NULL DEFAULT 1").run();
  } catch {}
  const initialRotation = await env.DB.prepare(
    "INSERT OR IGNORE INTO moon_profile_rotation (user_id, last_rotated_at, rotation_index, is_online) VALUES (?, unixepoch(), 0, 1)"
  ).bind(moon.id).run();
  if (initialRotation.meta?.changes) {
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      "INSERT INTO player_presence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = excluded.last_seen"
    ).bind(moon.id, now).run();
  }
  return moon;
}


async function ensureHackerAccount(env) {
  let hacker = await env.DB.prepare(
    "SELECT id, is_platform_account FROM users WHERE lower(username) = 'hacker' AND is_terminated = 0 LIMIT 1"
  ).first();

  if (!hacker) {
    const reservation = await env.DB.prepare(
      "SELECT username FROM username_reservations WHERE lower(username) = 'hacker' AND reserved_until > ? LIMIT 1"
    ).bind(Math.floor(Date.now() / 1000)).first();
    if (reservation) return null;

    const hackerId = randomHex(16);
    const salt = randomHex(16);
    const unusablePasswordHash = salt + "$" + await passwordHash(randomHex(48), salt);
    try {
      await env.DB.prepare(
        "INSERT INTO users (id, username, email, password_hash, joined_at, is_platform_account, is_verified) VALUES (?, 'Hacker', 'hacker@accounts.infinitymetaverse.invalid', ?, ?, 1, 1)"
      ).bind(hackerId, unusablePasswordHash, JOINED_ACHIEVEMENT_EPOCH).run();
    } catch {}
    hacker = await env.DB.prepare(
      "SELECT id, is_platform_account FROM users WHERE lower(username) = 'hacker' AND is_terminated = 0 LIMIT 1"
    ).first();
  }

  // Never take over a player-owned account with this username.
  if (!hacker || Number(hacker.is_platform_account) !== 1) return null;

  await env.DB.prepare(
    "INSERT OR IGNORE INTO profiles (user_id, display_name, description, status, avatar_color) VALUES (?, 'Hacker', 'Hi, Im Evil ChatGPT' || char(10) || 'I''m She/Her Please Respect anyone.' || char(10) || 'Add me to chat.', 'Y̷O̷U̷ ̷A̷R̷E̷ ̷N̷O̷T̷ ̷A̷L̷O̷N̷E̷.̷ ̷T̷H̷E̷ ̷S̷I̷G̷N̷A̷L̷ ̷I̷S̷ ̷W̷A̷T̷C̷H̷I̷N̷G̷.̷', '#d94b4b')"
  ).bind(hacker.id).run();
  await env.DB.prepare(
    "UPDATE profiles SET display_name = 'Hacker', description = 'Hi, Im Evil ChatGPT' || char(10) || 'I''m She/Her Please Respect anyone.' || char(10) || 'Add me to chat.', status = 'Y̷O̷U̷ ̷A̷R̷E̷ ̷N̷O̷T̷ ̷A̷L̷O̷N̷E̷.̷ ̷T̷H̷E̷ ̷S̷I̷G̷N̷A̷L̷ ̷I̷S̷ ̷W̷A̷T̷C̷H̷I̷N̷G̷.̷', avatar_color = '#d94b4b' WHERE user_id = ?"
  ).bind(hacker.id).run();
  await env.DB.prepare("UPDATE users SET is_verified = 1 WHERE id = ?").bind(hacker.id).run();
  return hacker;
}

async function rotateMoonProfile(env) {
  const moon = await ensureMoonAccount(env);
  if (!moon) return;
  const rotation = await env.DB.prepare(
    "SELECT last_rotated_at, rotation_index, is_online FROM moon_profile_rotation WHERE user_id = ? LIMIT 1"
  ).bind(moon.id).first();
  if (!rotation) return;

  const now = Math.floor(Date.now() / 1000);
  if (now - Number(rotation.last_rotated_at || 0) < 5 * 60 * 60) return;

  const nextIndex = (Number(rotation.rotation_index || 0) + 1) % MOON_STATUSES.length;
  const nextOnline = Number(rotation.is_online) === 1 ? 0 : 1;
  const claimed = await env.DB.prepare(
    "UPDATE moon_profile_rotation SET last_rotated_at = ?, rotation_index = ?, is_online = ? WHERE user_id = ? AND last_rotated_at = ?"
  ).bind(now, nextIndex, nextOnline, moon.id, rotation.last_rotated_at).run();
  if (!claimed.meta?.changes) return;

  const nextStatus = nextOnline
    ? MOON_STATUSES[nextIndex]
    : "Sleeping peacefully under the moonlight. 🌙💤";
  const nextBio = nextOnline
    ? MOON_BIOS[nextIndex]
    : MOON_BIOS[(nextIndex + 3) % MOON_BIOS.length];

  await env.DB.prepare(
    "UPDATE profiles SET display_name = 'Moon_Guest', description = ?, status = ?, updated_at = ? WHERE user_id = ?"
  ).bind(nextBio, nextStatus, now, moon.id).run();

  // Presence is normally considered online for five minutes after last_seen.
  // Set it explicitly so Moon's profile follows the scheduled online/offline cycle.
  await env.DB.prepare(
    "INSERT INTO player_presence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = excluded.last_seen"
  ).bind(moon.id, nextOnline ? now : now - 301).run();
}

async function ensureJoinedAchievementEpoch(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS imv_migrations (migration_key TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)").run();
  const migration = await env.DB.prepare("SELECT migration_key FROM imv_migrations WHERE migration_key = 'joined-achievements-2026-epoch' LIMIT 1").first();
  if (migration) return;
  // Existing accounts, including the platform ChatGPT account, share the agreed launch date.
  await env.DB.prepare("UPDATE users SET joined_at = ? WHERE joined_at IS NULL OR joined_at <> ?")
    .bind(JOINED_ACHIEVEMENT_EPOCH, JOINED_ACHIEVEMENT_EPOCH).run();
  await env.DB.prepare("INSERT OR IGNORE INTO imv_migrations (migration_key, applied_at) VALUES ('joined-achievements-2026-epoch', ?)")
    .bind(Math.floor(Date.now() / 1000)).run();
}

async function ensureWallet(env, userId) {
  await env.DB.prepare("INSERT OR IGNORE INTO imv_wallets (user_id, balance) VALUES (?, '500')").bind(userId).run();
}

async function changeWallet(env, userId, delta) {
  // Compare-and-swap keeps arbitrary-precision decimal balances exact and prevents
  // concurrent requests from overwriting one another.
  for (let attempt = 0; attempt < 20; attempt++) {
    await ensureWallet(env, userId);
    const row = await env.DB.prepare("SELECT balance, typeof(balance) AS balance_type FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(userId).first();
    const currentText = String(row?.balance ?? "0");
    if (!/^\d+$/.test(currentText)) return { ok: false, reason: "invalid_balance" };
    const current = BigInt(currentText);
    const next = current + delta;
    if (next < 0n) return { ok: false, reason: "insufficient", balance: current.toString() };
    if (next > MAX_INFBux_BALANCE) return { ok: false, reason: "maximum", balance: current.toString() };
    // Until migration 0018 has been applied, SQLite still stores INTEGER balances.
    if (row?.balance_type !== "text" && next > 9007199254740991n) return { ok: false, reason: "migration_required", balance: current.toString() };
    const result = await env.DB.prepare(
      "UPDATE imv_wallets SET balance = ?, updated_at = unixepoch() WHERE user_id = ? AND balance = ?"
    ).bind(next.toString(), userId, currentText).run();
    if (result.meta?.changes) {
      await autoVerifyEligibleUsers(env);
      return { ok: true, balance: next.toString() };
    }
  }
  return { ok: false, reason: "busy" };
}


async function autoVerifyEligibleUsers(env) {
  // Verification is permanent once granted: this only promotes accounts that
  // are currently unverified and never clears an existing verified status.
  const candidates = await env.DB.prepare(
    "SELECT u.id, (SELECT COUNT(*) FROM follows f WHERE f.followed_id = u.id) AS followers, (SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id) AS followings, COALESCE((SELECT w.balance FROM imv_wallets w WHERE w.user_id = u.id LIMIT 1), '0') AS balance FROM users u WHERE u.is_verified = 0 AND u.is_terminated = 0 AND u.is_permanently_banned = 0 AND NOT EXISTS (SELECT 1 FROM username_history h WHERE h.user_id = u.id)"
  ).all();

  for (const candidate of candidates.results || []) {
    const followers = Number(candidate.followers || 0);
    const followings = Number(candidate.followings || 0);
    const balanceText = String(candidate.balance ?? "0");
    let hasEnoughInfBux = false;
    if (/^\\d+$/.test(balanceText)) {
      try { hasEnoughInfBux = BigInt(balanceText) >= 6000000000n; } catch {}
    }
    if (followers >= 200 || followings >= 4000 || hasEnoughInfBux) {
      await env.DB.prepare(
        "UPDATE users SET is_verified = 1 WHERE id = ? AND is_verified = 0"
      ).bind(candidate.id).run();
    }
  }
}


async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return hex(new Uint8Array(bytes));
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: Uint8Array.from(salt.match(/../g), part => parseInt(part, 16)), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return hex(new Uint8Array(bits));
}

function sessionCookie(token, maxAge) {
  return `__Host-imv_session=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${maxAge}`;
}

function readCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  const item = cookies.split(";").map(value => value.trim()).find(value => value.startsWith(name + "="));
  return item ? item.slice(name.length + 1) : null;
}

async function bodyJson(request) {
  try { return await request.json(); } catch { return null; }
}

async function createSession(env, userId) {
  const token = randomHex(32);
  const tokenHash = await digest(token);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
  ).bind(tokenHash, userId, expiresAt).run();
  return token;
}

async function currentUser(request, env) {
  const token = readCookie(request, "__Host-imv_session");
  if (!token) return null;
  const tokenHash = await digest(token);
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_testing_roles (user_id TEXT NOT NULL, role_key TEXT NOT NULL CHECK (role_key IN ('tester')), granted_at INTEGER NOT NULL, granted_by TEXT NOT NULL, PRIMARY KEY (user_id, role_key))").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_premium_trials (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, started_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, is_active INTEGER NOT NULL DEFAULT 1)").run();
  await env.DB.prepare("UPDATE users SET is_premium = 0 WHERE id IN (SELECT user_id FROM user_premium_trials WHERE expires_at <= ? AND is_active = 1)").bind(now).run();
  await env.DB.prepare("UPDATE user_premium_trials SET is_active = 0 WHERE expires_at <= ? AND is_active = 1").bind(now).run();
  const row = await env.DB.prepare(
    "SELECT users.id, users.public_id, users.username, users.email, users.is_admin, users.is_premium, users.is_verified, CASE WHEN EXISTS (SELECT 1 FROM user_testing_roles tr WHERE tr.user_id = users.id AND tr.role_key = 'tester') THEN 1 ELSE 0 END AS is_tester FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.is_terminated = 0 AND users.is_banned = 0 AND users.is_permanently_banned = 0 LIMIT 1"
  ).bind(tokenHash, now).first();
  return row || null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);

    if (request.method === "OPTIONS") {
      if (!isAllowedOrigin(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }

    await ensureJoinedAchievementEpoch(env);

    if (request.method === "GET" && url.pathname === "/") {
      return json({
        name: "InfinityMetaVerse API",
        status: "online",
        databaseBinding: Boolean(env.DB)
      });
    }

    if (request.method === "GET" && url.pathname === "/api/roblox/avatar3d/9449043926") {
      if (!env.ROBLOX_API_KEY) {
        return json({ error: "Roblox avatar integration is not configured." }, 503, headers);
      }
      try {
        const upstream = await fetch("https://thumbnails.roblox.com/v1/users/avatar-3d?userId=9449043926", {
          headers: { "x-api-key": env.ROBLOX_API_KEY, "Accept": "application/json" }
        });
        const payload = await upstream.json().catch(() => null);
        if (!upstream.ok) {
          return json({
            error: "Roblox could not provide the 3D avatar.",
            upstream_status: upstream.status
          }, upstream.status === 401 || upstream.status === 403 ? 502 : upstream.status, {
            ...headers,
            "Cache-Control": "no-store"
          });
        }
        return json(payload, 200, {
          ...headers,
          "Cache-Control": "public, max-age=300"
        });
      } catch {
        return json({ error: "Could not reach Roblox avatar services." }, 502, headers);
      }
    }

    if (request.method === "GET" && url.pathname === "/api/roblox/avatar3d/outfit") {
      try {
        const upstream = await fetch("https://avatar.roblox.com/v1/users/9449043926/avatar", {
          headers: { "Accept": "application/json" }
        });
        const payload = await upstream.json().catch(() => null);
        if (!upstream.ok || !payload) {
          return json({
            error: "Could not retrieve Marrlow's Roblox avatar outfit.",
            upstream_status: upstream.status
          }, 502, headers);
        }
        return json(payload, 200, {
          ...headers,
          "Cache-Control": "public, max-age=300"
        });
      } catch {
        return json({ error: "Could not reach Roblox avatar outfit service." }, 502, headers);
      }
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/roblox/avatar3d/model-assets/")) {
      // These hashes come only from Marrlow's completed Roblox 3D-avatar descriptor.
      // This is deliberately a closed allowlist, not a general-purpose CDN proxy.
      const modelAssetHashes = new Set([
        "30DAY-8c748c39c7ca0114450c2f76016b7313",
        "30DAY-542babedea4a4b42354910a6585366bd",
        "30DAY-94ce8a6c6e304d83ccc3995b11c98e53",
        "30DAY-6a905a0927023ce9a7efd43e9439bbe8",
        "30DAY-1e4f24bde414e540d2dd0529a2135500",
        "30DAY-b01a87cbd4a22b1b97c135025d79840b",
        "30DAY-e2a97c97f3f541aa0d01509b8793de51",
        "30DAY-9aed6756aa192f136098b9f608497603",
        "30DAY-59480671cf2f470f33226104087ffa68"
      ]);
      const hash = decodeURIComponent(url.pathname.slice("/api/roblox/avatar3d/model-assets/".length));
      if (!modelAssetHashes.has(hash)) {
        return json({ error: "This file is not part of Marrlow's approved 3D avatar model." }, 404, headers);
      }
      let shard = 31;
      for (let i = 0; i < Math.min(38, hash.length); i++) shard ^= hash.charCodeAt(i);
      const cdnUrl = "https://t" + (shard % 8) + ".rbxcdn.com/" + hash;
      try {
        const asset = await fetch(cdnUrl, {
          headers: { "Accept": "application/octet-stream, text/plain, image/png, */*" }
        });
        if (!asset.ok) {
          return json({
            error: "Roblox's model CDN could not provide this avatar file.",
            upstream_status: asset.status
          }, 502, { ...headers, "Cache-Control": "no-store" });
        }
        return new Response(asset.body, {
          status: 200,
          headers: {
            ...headers,
            "Content-Type": asset.headers.get("Content-Type") || "application/octet-stream",
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff"
          }
        });
      } catch {
        return json({ error: "Could not retrieve this Roblox avatar model file." }, 502, headers);
      }
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/roblox/avatar3d/assets/")) {
      if (!env.ROBLOX_API_KEY) {
        return json({ error: "Roblox asset delivery is not configured." }, 503, headers);
      }

      // Only allow the harmless avatar body, clothing, and accessory assets
      // returned in Marrlow's confirmed outfit. Gear items are deliberately excluded.
      const allowedAvatarAssets = new Set([
        "86499666", "86499698", "86499716",
        "5731050224", "99307180311888", "102262482972693",
        "94691650237071", "90542997934312",
        "102385571811677", "131085105415887", "132177782600002",
        "132695226278420"
      ]);
      const assetId = url.pathname.slice("/api/roblox/avatar3d/assets/".length);
      if (!/^\d{1,20}$/.test(assetId) || !allowedAvatarAssets.has(assetId)) {
        return json({ error: "This asset is not in Marrlow's approved avatar asset list." }, 404, headers);
      }

      try {
        const delivery = await fetch(
          "https://apis.roblox.com/asset-delivery-api/v1/assetId/" + assetId,
          { headers: { "x-api-key": env.ROBLOX_API_KEY, "Accept": "application/json" } }
        );
        const deliveryPayload = await delivery.json().catch(() => null);
        if (!delivery.ok || !deliveryPayload) {
          return json({
            error: "Roblox Asset Delivery could not provide this avatar item.",
            upstream_status: delivery.status
          }, 502, { ...headers, "Cache-Control": "no-store" });
        }

        const location = deliveryPayload.location ||
          deliveryPayload.locations?.[0]?.location;
        if (typeof location !== "string") {
          return json({ error: "Roblox did not return an asset download location." }, 502, headers);
        }

        const downloadUrl = new URL(location);
        if (downloadUrl.protocol !== "https:" ||
            !(downloadUrl.hostname === "rbxcdn.com" || downloadUrl.hostname.endsWith(".rbxcdn.com"))) {
          return json({ error: "Roblox returned an unexpected asset download host." }, 502, headers);
        }

        const asset = await fetch(downloadUrl.toString(), {
          headers: { "Accept-Encoding": "gzip" }
        });
        if (!asset.ok) {
          return json({
            error: "Could not download the Roblox avatar item.",
            upstream_status: asset.status
          }, 502, headers);
        }

        return new Response(asset.body, {
          status: 200,
          headers: {
            ...headers,
            "Content-Type": asset.headers.get("Content-Type") || "application/octet-stream",
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff"
          }
        });
      } catch {
        return json({ error: "Could not retrieve the Roblox avatar item." }, 502, headers);
      }
    }

    if (request.method === "GET" && url.pathname === "/api/roblox/avatar3d/model") {
      const modelUrl = "https://t5.rbxcdn.com/30DAY-Avatar-23DBF2555077A9B0923717198863A92D-Obj";
      try {
        const upstream = await fetch(modelUrl, {
          headers: { "Accept": "text/plain, application/octet-stream, */*" }
        });
        if (!upstream.ok) {
          return json({ error: "Could not retrieve Roblox avatar model descriptor.", upstream_status: upstream.status }, 502, headers);
        }
        const body = await upstream.text();
        return new Response(body, {
          status: 200,
          headers: {
            ...headers,
            "Content-Type": upstream.headers.get("Content-Type") || "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=300",
            "X-Roblox-Asset-Content-Type": upstream.headers.get("Content-Type") || "unknown"
          }
        });
      } catch {
        return json({ error: "Could not reach Roblox avatar model CDN." }, 502, headers);
      }
    }

    if (request.method === "GET" && url.pathname === "/api/roblox/avatar3d/assets/obj") {
      const assetId = "30DAY-542babedea4a4b42354910a6585366bd";
      try {
        const upstream = await fetch("https://t7.rbxcdn.com/" + assetId, {
          headers: { "Accept": "application/octet-stream, text/plain, */*" }
        });
        if (!upstream.ok) {
          return json({ error: "Could not retrieve the Roblox OBJ asset.", upstream_status: upstream.status }, 502, headers);
        }
        return new Response(upstream.body, {
          status: 200,
          headers: {
            ...headers,
            "Content-Type": upstream.headers.get("Content-Type") || "application/octet-stream",
            "Cache-Control": "public, max-age=3600"
          }
        });
      } catch {
        return json({ error: "Could not reach the Roblox OBJ asset CDN." }, 502, headers);
      }
    }

    if (!env.DB) return json({ error: "Database is not configured." }, 500, headers);
    if (!isAllowedOrigin(origin)) return json({ error: "Origin not allowed." }, 403);
    const premiumExpiryNow = Math.floor(Date.now() / 1000);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_premium_trials (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, started_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, is_active INTEGER NOT NULL DEFAULT 1)").run();
    await env.DB.prepare("UPDATE users SET is_premium = 0 WHERE id IN (SELECT user_id FROM user_premium_trials WHERE expires_at <= ? AND is_active = 1)").bind(premiumExpiryNow).run();
    await env.DB.prepare("UPDATE user_premium_trials SET is_active = 0 WHERE expires_at <= ? AND is_active = 1").bind(premiumExpiryNow).run();


    if (request.method === "GET" && url.pathname === "/api/username-availability") {
      const username = String(url.searchParams.get("username") || "").trim();
      if (!/^(?!.*_.*_)[A-Za-z0-9_]{3,20}$/.test(username)) {
        return json({ available: false, message: "Username must be 3–20 characters using letters and numbers, with at most one underscore." }, 200, headers);
      }
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("DELETE FROM username_reservations WHERE reserved_until <= ?").bind(now).run();
      const taken = await env.DB.prepare("SELECT id FROM users WHERE lower(username) = lower(?) AND is_terminated = 0 LIMIT 1").bind(username).first();
      const historical = await env.DB.prepare("SELECT h.username FROM username_history h JOIN users u ON u.id = h.user_id WHERE lower(h.username) = lower(?) AND u.is_terminated = 0 LIMIT 1").bind(username).first();
      const reserved = await env.DB.prepare("SELECT username FROM username_reservations WHERE lower(username) = lower(?) AND reserved_until > ? LIMIT 1").bind(username, now).first();
      const platformName = username.toLowerCase() === "chatgpt";
      const inappropriate = containsBlockedLanguage(username);
      const reservedPlatformName = containsReservedPlatformName(username);
      const available = !taken && !historical && !reserved && !platformName && !inappropriate && !reservedPlatformName;
      return json({ available, message: reservedPlatformName ? "That username is reserved for an official platform identity." : (inappropriate ? "That username contains inappropriate language." : (available ? "Username is available" : "Username taken by players")) }, 200, headers);
    }

    if (request.method === "GET" && url.pathname === "/api/catalog") {
      const result = await env.DB.prepare("SELECT id, name, item_type, asset_url, price FROM avatar_items ORDER BY item_type, price, name LIMIT 200").all();
      return json({ items: result.results || [], currency: "InfBux" }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/catalog/purchase") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to shop in the Catalog." }, 401, headers);
      const body = await bodyJson(request);
      const itemId = String(body?.item_id || "");
      const item = await env.DB.prepare("SELECT id, name, price FROM avatar_items WHERE id = ? LIMIT 1").bind(itemId).first();
      if (!item) return json({ error: "That Catalog item is unavailable." }, 404, headers);
      const owned = await env.DB.prepare("SELECT 1 AS owned FROM inventory WHERE user_id = ? AND item_id = ? LIMIT 1").bind(user.id, itemId).first();
      if (owned) return json({ error: "You already own this item." }, 409, headers);
      const price = parseInfBuxAmount(String(item.price || 0));
      if (price === null) return json({ error: "This Catalog price is invalid." }, 400, headers);
      await ensureWallet(env, user.id);
      if (price > 0n) {
        const charged = await changeWallet(env, user.id, -price);
        if (!charged.ok) {
          const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ?").bind(user.id).first();
          return json({ error: "Not enough InfBux. You have " + String(wallet?.balance || "0") + " InfBux.", balance: String(wallet?.balance || "0") }, 400, headers);
        }
      }
      try {
        await env.DB.prepare("INSERT INTO inventory (user_id, item_id) VALUES (?, ?)").bind(user.id, itemId).run();
      } catch {
        if (price > 0n) await changeWallet(env, user.id, price);
        return json({ error: "Purchase could not be completed. Your balance was restored." }, 409, headers);
      }
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ?").bind(user.id).first();
      return json({ ok: true, item: item.name, balance: String(wallet?.balance || "0") }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/register") {
      const body = await bodyJson(request);
      const username = String(body?.username || "").trim();
      const email = username.toLowerCase() + "@accounts.infinitymetaverse.invalid";
      const password = String(body?.password || "");
      if (containsBlockedLanguage(username)) return json({ error: "That username contains inappropriate language. Please choose another." }, 400, headers);
      if (containsReservedPlatformName(username)) return json({ error: "That username is reserved for an official platform identity." }, 400, headers);
      if (containsReservedPlatformName(username)) return json({ error: "That username is reserved for an official platform identity." }, 400, headers);

      if (!/^(?!.*_.*_)[A-Za-z0-9_]{3,20}$/.test(username)) {
        return json({ error: "Username must be 3–20 characters using letters and numbers, with at most one underscore." }, 400, headers);
      }
      if (password.length < 10 || password.length > 128) {
        return json({ error: "Password must be between 10 and 128 characters." }, 400, headers);
      }

      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("DELETE FROM username_reservations WHERE reserved_until <= ?").bind(now).run();
      const reservation = await env.DB.prepare(
        "SELECT username FROM username_reservations WHERE lower(username) = lower(?) AND reserved_until > ? LIMIT 1"
      ).bind(username, now).first();
      const historicalName = await env.DB.prepare(
        "SELECT h.username FROM username_history h JOIN users u ON u.id = h.user_id WHERE lower(h.username) = lower(?) AND u.is_terminated = 0 LIMIT 1"
      ).bind(username).first();
      if (reservation) return json({ error: "That username is temporarily reserved." }, 409, headers);
      if (historicalName) return json({ error: "That username is reserved as an active player's previous username." }, 409, headers);
      if (username.toLowerCase() === "chatgpt") {
        const wasTerminated = await env.DB.prepare(
          "SELECT 1 AS found FROM username_history h JOIN users u ON u.id = h.user_id WHERE lower(h.username) = 'chatgpt' AND u.is_terminated = 1 LIMIT 1"
        ).first();
        if (!wasTerminated) {
          return json({ error: "The ChatGPT username is reserved for the platform account." }, 409, headers);
        }
      }

      const salt = randomHex(16);
      const storedHash = salt + "$" + await passwordHash(password, salt);
      const id = randomHex(16);

      try {
        await env.DB.prepare(
          "INSERT INTO users (id, username, email, password_hash, joined_at) VALUES (?, ?, ?, ?, ?)"
        ).bind(id, username, email, storedHash, now).run();
      } catch {
        return json({ error: "That username or email may already be registered." }, 409, headers);
      }

      const createdUser = await env.DB.prepare("SELECT public_id FROM users WHERE id = ? LIMIT 1").bind(id).first();
      await ensureMoonAccount(env);
      const builderGirl = await env.DB.prepare("SELECT id FROM users WHERE public_id = 1 AND is_terminated = 0 LIMIT 1").first();
      if (builderGirl && builderGirl.id !== id) {
        await env.DB.prepare("INSERT OR IGNORE INTO follows (follower_id, followed_id) VALUES (?, ?)")
          .bind(builderGirl.id, id).run();
      }
      const token = await createSession(env, id);
      return json({ ok: true, user: { id, public_id: createdUser.public_id, username, email } }, 201, {
        ...headers,
        "Set-Cookie": sessionCookie(token, SESSION_SECONDS)
      });
    }

    if (request.method === "POST" && url.pathname === "/api/login") {
      const body = await bodyJson(request);
      const identifier = String(body?.identifier || "").trim();
      const password = String(body?.password || "");
      if (!identifier || !password) return json({ error: "Enter your username or email and password." }, 400, headers);

      const user = await env.DB.prepare(
        "SELECT id, public_id, username, email, password_hash, is_banned, is_permanently_banned FROM users WHERE is_terminated = 0 AND (lower(email) = lower(?) OR lower(username) = lower(?) OR (EXISTS (SELECT 1 FROM username_history h WHERE h.user_id = users.id AND lower(h.username) = lower(?)) AND NOT EXISTS (SELECT 1 FROM users current_name WHERE lower(current_name.username) = lower(?) AND current_name.is_terminated = 0))) LIMIT 1"
      ).bind(identifier, identifier, identifier, identifier).first();

      if (!user || user.is_banned === 1 || user.is_permanently_banned === 1 || !String(user.password_hash).includes("$")) {
        return json({ error: "Incorrect username/email or password." }, 401, headers);
      }

      const [salt, savedHash] = user.password_hash.split("$");
      const candidate = await passwordHash(password, salt);
      if (candidate !== savedHash) return json({ error: "Incorrect username/email or password." }, 401, headers);
      await sanitizeInappropriateUsername(env, user);

      const token = await createSession(env, user.id);
      return json({ ok: true, user: { id: user.id, public_id: user.public_id, username: user.username, email: user.email } }, 200, {
        ...headers,
        "Set-Cookie": sessionCookie(token, SESSION_SECONDS)
      });
    }

    if (request.method === "POST" && url.pathname === "/api/username") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to change your username." }, 401, headers);
      const body = await bodyJson(request);
      const username = String(body?.username || "").trim();
      if (!/^(?!.*_.*_)[A-Za-z0-9_]{3,20}$/.test(username)) return json({ error: "Username must be 3–20 characters using letters and numbers, with at most one underscore." }, 400, headers);
      if (containsBlockedLanguage(username)) return json({ error: "That username contains inappropriate language. Please choose another." }, 400, headers);
      if (containsReservedPlatformName(username)) return json({ error: "That username is reserved for an official platform identity." }, 400, headers);
      if (username.toLowerCase() === user.username.toLowerCase()) return json({ ok: true, username: user.username, balance: null }, 200, headers);
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("DELETE FROM username_reservations WHERE reserved_until <= ?").bind(now).run();
      const reservation = await env.DB.prepare("SELECT username FROM username_reservations WHERE lower(username) = lower(?) AND reserved_until > ? LIMIT 1").bind(username, now).first();
      const taken = await env.DB.prepare("SELECT id FROM users WHERE lower(username) = lower(?) AND is_terminated = 0 LIMIT 1").bind(username).first();
      const historicalName = await env.DB.prepare("SELECT h.username FROM username_history h JOIN users u ON u.id = h.user_id WHERE lower(h.username) = lower(?) AND u.is_terminated = 0 AND u.id <> ? LIMIT 1").bind(username, user.id).first();
      if (reservation || taken || historicalName) return json({ error: "Username taken by players" }, 409, headers);
      const price = user.is_admin === 1 ? 200 : 10000;
      await ensureWallet(env, user.id);
      const charged = await changeWallet(env, user.id, -BigInt(price));
      if (!charged.ok) {
        const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ?").bind(user.id).first();
        return json({ error: "Changing your username costs " + price.toLocaleString() + " InfBux. Your balance is " + String(wallet?.balance || "0") + ".", balance: String(wallet?.balance || "0") }, 400, headers);
      }
      await env.DB.prepare("INSERT OR IGNORE INTO username_history (user_id, username) VALUES (?, ?)").bind(user.id, user.username).run();
      const email = username.toLowerCase() + "@accounts.infinitymetaverse.invalid";
      try {
        await env.DB.prepare("UPDATE users SET username = ?, email = ?, is_verified = 0 WHERE id = ?").bind(username, email, user.id).run();
      } catch {
        await changeWallet(env, user.id, BigInt(price));
        return json({ error: "Username is no longer available. Your InfBux was restored." }, 409, headers);
      }
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ?").bind(user.id).first();
      return json({ ok: true, username, previous_username: user.username, charged: String(price), balance: String(wallet?.balance || "0") }, 200, headers);
    }

    if (request.method === "GET" && url.pathname === "/api/me") {
      const user = await currentUser(request, env);
      if (!user) return json({ user: null }, 200, headers);
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare(
        "INSERT INTO player_presence (user_id, last_seen) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen = excluded.last_seen"
      ).bind(user.id, now).run();
      // The authenticated viewer is active now; expose that state to the homepage.
      user.is_online = 1;
      return json({ user }, 200, headers);
    }

    if (request.method === "GET" && url.pathname === "/api/wallet") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to view your InfBux balance." }, 401, headers);
      await ensureWallet(env, user.id);
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(user.id).first();
      return json({ balance: String(wallet?.balance || "0"), currency: "InfBux", maximum: MAX_INFBux_AMOUNT.toString() }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/game-session") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to earn InfBux." }, 401, headers);
      const body = await bodyJson(request);
      const active = body?.active === true && user.is_admin !== 1;
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("INSERT OR IGNORE INTO imv_wallets (user_id, balance) VALUES (?, 500)").bind(user.id).run();
      const session = await env.DB.prepare("SELECT last_ping, progress_seconds FROM game_play_sessions WHERE user_id = ? LIMIT 1").bind(user.id).first();
      let progress = 0;
      let earned = 0;
      if (active && session && now >= session.last_ping && now - session.last_ping <= 35) {
        progress = Math.max(0, Number(session.progress_seconds || 0)) + Math.min(20, now - session.last_ping);
        if (progress >= 60) {
          earned = Math.floor(progress / 60);
          progress %= 60;
          await changeWallet(env, user.id, BigInt(earned));
        }
      }
      await env.DB.prepare(
        "INSERT INTO game_play_sessions (user_id, last_ping, progress_seconds) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET last_ping = excluded.last_ping, progress_seconds = excluded.progress_seconds"
      ).bind(user.id, now, active ? progress : 0).run();
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(user.id).first();
      return json({ ok: true, balance: String(wallet?.balance || "0"), earned: String(earned), currency: "InfBux" }, 200, headers);
    }

    if (request.method === "GET" && url.pathname === "/api/players") {
      await ensureProfileStatusColumn(env);
      await autoVerifyEligibleUsers(env);
      // Create the platform-managed assistant account once, unless it was terminated
      // or another user has claimed the released username.
      let assistant = await env.DB.prepare(
        "SELECT id FROM users WHERE lower(username) = 'chatgpt' AND is_platform_account = 1 AND is_terminated = 0 LIMIT 1"
      ).first();
      if (!assistant && await env.DB.prepare("SELECT id FROM users WHERE is_platform_account = 0 AND is_terminated = 0 LIMIT 1").first()) {
        const previouslyTerminated = await env.DB.prepare(
          "SELECT 1 AS found FROM username_history h JOIN users u ON u.id = h.user_id WHERE lower(h.username) = 'chatgpt' AND u.is_terminated = 1 LIMIT 1"
        ).first();
        const activeClaim = await env.DB.prepare(
          "SELECT id FROM users WHERE lower(username) = 'chatgpt' AND is_terminated = 0 LIMIT 1"
        ).first();
        const reservation = await env.DB.prepare(
          "SELECT username FROM username_reservations WHERE lower(username) = 'chatgpt' AND reserved_until > ? LIMIT 1"
        ).bind(Math.floor(Date.now() / 1000)).first();
        if (!previouslyTerminated && !activeClaim && !reservation) {
          const assistantId = randomHex(16);
          const assistantSalt = randomHex(16);
          const unusablePasswordHash = assistantSalt + "$" + await passwordHash(randomHex(48), assistantSalt);
          try {
            await env.DB.prepare(
              "INSERT INTO users (id, username, email, password_hash, joined_at, is_platform_account) VALUES (?, 'ChatGPT', 'chatgpt@accounts.infinitymetaverse.invalid', ?, ?, 1)"
            ).bind(assistantId, unusablePasswordHash, JOINED_ACHIEVEMENT_EPOCH).run();
            assistant = { id: assistantId };
          } catch {
            assistant = await env.DB.prepare(
              "SELECT id FROM users WHERE lower(username) = 'chatgpt' AND is_platform_account = 1 AND is_terminated = 0 LIMIT 1"
            ).first();
          }
        }
      }
      if (assistant) {
        // The platform account follows only players whose UIDs existed before its own UID.
        await env.DB.prepare(
          "INSERT OR IGNORE INTO follows (follower_id, followed_id) SELECT ?, id FROM users WHERE id <> ? AND public_id < (SELECT public_id FROM users WHERE id = ?) AND is_terminated = 0"
        ).bind(assistant.id, assistant.id, assistant.id).run();
        await env.DB.prepare(
          "INSERT OR IGNORE INTO profiles (user_id, display_name, description, avatar_color) VALUES (?, 'ChatGPT', 'Official InfinityMetaVerse AI assistant account. Platform-managed account, not a human player.', '#335fff')"
        ).bind(assistant.id).run();
        await env.DB.prepare(
          "UPDATE profiles SET avatar_config = ?, updated_at = unixepoch() WHERE user_id = ?"
        ).bind(CHATGPT_AVATAR_CONFIG, assistant.id).run();
        const mainAccount = await env.DB.prepare(
          "SELECT id FROM users WHERE lower(username) = 'roblox' AND is_terminated = 0 LIMIT 1"
        ).first();
        if (mainAccount && mainAccount.id !== assistant.id) {
          const existingFriendship = await env.DB.prepare(
            "SELECT 1 AS found FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?) LIMIT 1"
          ).bind(mainAccount.id, assistant.id, assistant.id, mainAccount.id).first();
          if (!existingFriendship) {
            await env.DB.prepare(
              "INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'accepted')"
            ).bind(mainAccount.id, assistant.id).run();
          }
        }
      }
      const builderGirl = await env.DB.prepare("SELECT id FROM users WHERE public_id = 1 AND is_terminated = 0 LIMIT 1").first();
      if (builderGirl) {
        await env.DB.prepare(
          "INSERT OR IGNORE INTO follows (follower_id, followed_id) SELECT ?, id FROM users WHERE id <> ? AND is_terminated = 0"
        ).bind(builderGirl.id, builderGirl.id).run();
      }
      await ensureHackerAccount(env);
      const query = String(url.searchParams.get("q") || "").trim().slice(0, 30);
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 30, 1), 50);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_testing_roles (user_id TEXT NOT NULL, role_key TEXT NOT NULL CHECK (role_key IN ('tester')), granted_at INTEGER NOT NULL, granted_by TEXT NOT NULL, PRIMARY KEY (user_id, role_key))").run();
      const result = await env.DB.prepare(
        "SELECT u.id, u.public_id, u.username, u.is_admin, u.is_premium, u.is_verified, CASE WHEN EXISTS (SELECT 1 FROM user_testing_roles tr WHERE tr.user_id = u.id AND tr.role_key = 'tester') THEN 1 ELSE 0 END AS is_tester, u.is_permanently_banned, COALESCE(u.joined_at, u.created_at) AS joined_at, COALESCE(p.display_name, u.username) AS display_name, COALESCE(p.description, '') AS description, COALESCE(p.status, '') AS status, COALESCE(p.avatar_color, '#7657d9') AS avatar_color, COALESCE(p.avatar_config, '{}') AS avatar_config, COALESCE(p.social_links, '[]') AS social_links, CASE WHEN lower(u.username) = 'hacker' OR pp.last_seen >= ? THEN 1 ELSE 0 END AS is_online FROM users u LEFT JOIN profiles p ON p.user_id = u.id LEFT JOIN player_presence pp ON pp.user_id = u.id WHERE u.is_terminated = 0 AND (? = '' OR instr(lower(u.username), lower(?)) > 0 OR instr(lower(COALESCE(p.display_name, '')), lower(?)) > 0) ORDER BY is_online DESC, u.username COLLATE NOCASE ASC LIMIT ?"
      ).bind(Math.floor(Date.now() / 1000) - 300, query, query, query, limit).all();
      const viewer = await currentUser(request, env);
      const canSeeMarrlowAvatar = String(viewer?.username || "").toLowerCase() === "marrlow";
      const players = await Promise.all((result.results || []).map(async player => {
        await sanitizeInappropriateUsername(env, player);
        if (!player.display_name || containsBlockedLanguage(player.display_name)) player.display_name = player.username;
        applyPlatformAvatar(player);
        if (String(player.username || "").toLowerCase() === "marrlow" && !canSeeMarrlowAvatar) {
          player.avatar_config = "{}";
          player.avatar_private = 1;
        }
        return player;
      }));
      return json({ players }, 200, headers);
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/users/") && url.pathname.endsWith("/profile")) {
      await ensureProfileStatusColumn(env);
      await autoVerifyEligibleUsers(env);
      const rawId = url.pathname.slice("/api/users/".length, -"/profile".length);
      const publicId = Number(rawId);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Player not found." }, 404, headers);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_testing_roles (user_id TEXT NOT NULL, role_key TEXT NOT NULL CHECK (role_key IN ('tester')), granted_at INTEGER NOT NULL, granted_by TEXT NOT NULL, PRIMARY KEY (user_id, role_key))").run();
      const player = await env.DB.prepare(
        "SELECT u.id, u.public_id, u.username, u.is_admin, u.is_premium, u.is_verified, u.is_permanently_banned, COALESCE(u.joined_at, u.created_at) AS joined_at, COALESCE(p.display_name, u.username) AS display_name, COALESCE(p.description, '') AS description, COALESCE(p.status, '') AS status, COALESCE(p.avatar_color, '#7657d9') AS avatar_color, COALESCE(p.avatar_config, '{}') AS avatar_config, COALESCE(p.social_links, '[]') AS social_links, CASE WHEN lower(u.username) = 'hacker' OR pp.last_seen >= ? THEN 1 ELSE 0 END AS is_online FROM users u LEFT JOIN profiles p ON p.user_id = u.id LEFT JOIN player_presence pp ON pp.user_id = u.id WHERE u.public_id = ? AND u.is_terminated = 0 AND u.is_permanently_banned = 0 LIMIT 1"
      ).bind(Math.floor(Date.now() / 1000) - 300, publicId).first();
      if (!player) return json({ error: "Player not found." }, 404, headers);
      await sanitizeInappropriateUsername(env, player);
      if (!player.display_name || containsBlockedLanguage(player.display_name)) player.display_name = player.username;
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(player.id).first();
      player.infbux_balance = String(wallet?.balance || "0");
      const testerRole = await env.DB.prepare("SELECT granted_at FROM user_testing_roles WHERE user_id = ? AND role_key = 'tester' LIMIT 1").bind(player.id).first();
      player.is_tester = testerRole ? 1 : 0;
      const history = await env.DB.prepare(
        "SELECT username FROM username_history WHERE user_id = (SELECT id FROM users WHERE public_id = ? LIMIT 1) ORDER BY changed_at ASC"
      ).bind(publicId).all();
      player.previous_usernames = (history.results || []).map(row => containsBlockedLanguage(row.username) ? "#######" : row.username);
      const badgeHistory = await env.DB.prepare(
        "SELECT action, created_at FROM moderation_logs WHERE target_id = ? AND action IN ('make_admin', 'verify', 'unverify', 'premium_grant', 'premium_revoke') ORDER BY created_at ASC"
      ).bind(player.id).all();
      const badgeDates = {};
      for (const entry of badgeHistory.results || []) {
        if (entry.action === "make_admin" && !badgeDates.administrator) badgeDates.administrator = entry.created_at;
        if (entry.action === "verify") badgeDates.verified = entry.created_at;
        if (entry.action === "unverify") delete badgeDates.verified;
        if (entry.action === "premium_grant") badgeDates.premium = entry.created_at;
        if (entry.action === "premium_revoke") delete badgeDates.premium;
      }
      if (testerRole) badgeDates.tester = testerRole.granted_at;
      player.badge_received_dates = badgeDates;
      if (Number(player.is_admin) === 1) {
        const terminatorProgress = await env.DB.prepare(
          "SELECT target_id, MIN(created_at) AS awarded_at FROM moderation_logs WHERE actor_id = ? AND target_id IS NOT NULL AND action IN ('ban', 'permanently_ban', 'terminate', 'permanently_terminate') GROUP BY target_id ORDER BY awarded_at ASC"
        ).bind(player.id).all();
        const distinctBans = terminatorProgress.results || [];
        player.has_account_terminator = distinctBans.length >= 2 ? 1 : 0;
        if (player.has_account_terminator) player.badge_received_dates.account_terminator = distinctBans[1].awarded_at;
      } else {
        player.has_account_terminator = 0;
      }
      if (Number(player.is_admin) === 1) {
        // The Administrator achievement is a platform-wide release dated today.
        player.badge_received_dates.administrator = Math.floor(Date.now() / 1000);
      }
      if (Number(player.is_admin) === 1 && ['marrlow', 'buildercat'].includes(String(player.username || '').toLowerCase())) {
        // The InfinityMetaVerse achievement uses the administrator account's original join date.
        player.badge_received_dates.infinity_metaverse = player.joined_at || player.created_at || null;
      }
      await attachTestingBadges(env, player, player.id);
      applyPlatformAvatar(player);
      await protectMarrlowAvatar(request, env, player);
      return json({ player }, 200, headers);
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/players/")) {
      await ensureProfileStatusColumn(env);
      let username;
      try { username = decodeURIComponent(url.pathname.slice("/api/players/".length)); }
      catch { return json({ error: "Invalid username." }, 400, headers); }
      if (!/^(?!.*_.*_)[A-Za-z0-9_]{3,20}$/.test(username)) return json({ error: "Player not found." }, 404, headers);
      const player = await env.DB.prepare(
        "SELECT u.id, u.public_id, u.username, u.is_admin, u.is_premium, u.is_verified, u.is_permanently_banned, COALESCE(u.joined_at, u.created_at) AS joined_at, COALESCE(p.display_name, u.username) AS display_name, COALESCE(p.description, '') AS description, COALESCE(p.status, '') AS status, COALESCE(p.avatar_color, '#7657d9') AS avatar_color, COALESCE(p.avatar_config, '{}') AS avatar_config, CASE WHEN lower(u.username) = 'hacker' OR pp.last_seen >= ? THEN 1 ELSE 0 END AS is_online FROM users u LEFT JOIN profiles p ON p.user_id = u.id LEFT JOIN player_presence pp ON pp.user_id = u.id WHERE lower(u.username) = lower(?) AND u.is_terminated = 0 AND u.is_permanently_banned = 0 LIMIT 1"
      ).bind(Math.floor(Date.now() / 1000) - 300, username).first();
      if (!player) return json({ error: "Player not found." }, 404, headers);
      await sanitizeInappropriateUsername(env, player);
      if (!player.display_name || containsBlockedLanguage(player.display_name)) player.display_name = player.username;
      const history = await env.DB.prepare(
        "SELECT username FROM username_history WHERE user_id = ? ORDER BY changed_at ASC"
      ).bind(player.id).all();
      player.previous_usernames = (history.results || []).map(row => containsBlockedLanguage(row.username) ? "#######" : row.username);
      const badgeHistory = await env.DB.prepare(
        "SELECT action, created_at FROM moderation_logs WHERE target_id = ? AND action IN ('make_admin', 'verify', 'unverify', 'premium_grant', 'premium_revoke') ORDER BY created_at ASC"
      ).bind(player.id).all();
      const badgeDates = {};
      for (const entry of badgeHistory.results || []) {
        if (entry.action === "make_admin" && !badgeDates.administrator) badgeDates.administrator = entry.created_at;
        if (entry.action === "verify") badgeDates.verified = entry.created_at;
        if (entry.action === "unverify") delete badgeDates.verified;
        if (entry.action === "premium_grant") badgeDates.premium = entry.created_at;
        if (entry.action === "premium_revoke") delete badgeDates.premium;
      }
      player.badge_received_dates = badgeDates;
      if (Number(player.is_admin) === 1) {
        const terminatorProgress = await env.DB.prepare(
          "SELECT target_id, MIN(created_at) AS awarded_at FROM moderation_logs WHERE actor_id = ? AND target_id IS NOT NULL AND action IN ('ban', 'permanently_ban', 'terminate', 'permanently_terminate') GROUP BY target_id ORDER BY awarded_at ASC"
        ).bind(player.id).all();
        const distinctBans = terminatorProgress.results || [];
        player.has_account_terminator = distinctBans.length >= 2 ? 1 : 0;
        if (player.has_account_terminator) player.badge_received_dates.account_terminator = distinctBans[1].awarded_at;
      } else {
        player.has_account_terminator = 0;
      }
      if (Number(player.is_admin) === 1) {
        player.badge_received_dates.administrator = Math.floor(Date.now() / 1000);
      }
      if (Number(player.is_admin) === 1 && ['marrlow', 'buildercat'].includes(String(player.username || '').toLowerCase())) {
        player.badge_received_dates.infinity_metaverse = player.joined_at || player.created_at || null;
      }
      await attachTestingBadges(env, player, player.id);
      delete player.id;
      applyPlatformAvatar(player);
      await protectMarrlowAvatar(request, env, player);
      return json({ player }, 200, headers);
    }

    const publicCollectionMatch = url.pathname.match(/^\/api\/users\/(\d+)\/(inventory|favourites)$/);
    if (request.method === "GET" && publicCollectionMatch) {
      const publicId = Number(publicCollectionMatch[1]);
      const kind = publicCollectionMatch[2];
      const target = await env.DB.prepare("SELECT id FROM users WHERE public_id = ? AND is_terminated = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      if (kind === "inventory") {
        const items = await env.DB.prepare(
          "SELECT a.id, a.name, a.item_type, a.asset_url, i.acquired_at FROM inventory i JOIN avatar_items a ON a.id = i.item_id WHERE i.user_id = ? ORDER BY i.acquired_at DESC LIMIT 100"
        ).bind(target.id).all();
        return json({ items: items.results || [] }, 200, headers);
      }
      const games = await env.DB.prepare(
        "SELECT g.id, g.title, g.description, g.thumbnail_url, g.launch_path, f.created_at AS favourited_at FROM game_favourites f JOIN games g ON g.id = f.game_id WHERE f.user_id = ? ORDER BY f.created_at DESC LIMIT 100"
      ).bind(target.id).all();
      return json({ favourites: games.results || [] }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/logout") {
      const token = readCookie(request, "__Host-imv_session");
      if (token) {
        const tokenHash = await digest(token);
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
      }
      return json({ ok: true }, 200, {
        ...headers,
        "Set-Cookie": sessionCookie("", 0)
      });
    }

    if (request.method === "POST" && url.pathname === "/api/admin/tester-role") {
      const admin = await currentUser(request, env);
      if (!admin || admin.is_admin !== 1) return json({ error: "Administrator access required." }, 403, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0 || typeof body?.grant !== "boolean") return json({ error: "Enter a valid player ID and choose Grant or Remove Tester." }, 400, headers);
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? AND is_terminated = 0 AND is_permanently_banned = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found or account is unavailable." }, 404, headers);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_testing_roles (user_id TEXT NOT NULL, role_key TEXT NOT NULL CHECK (role_key IN ('tester')), granted_at INTEGER NOT NULL, granted_by TEXT NOT NULL, PRIMARY KEY (user_id, role_key))").run();
      const now = Math.floor(Date.now() / 1000);
      if (body.grant) {
        await env.DB.prepare("INSERT OR IGNORE INTO user_testing_roles (user_id, role_key, granted_at, granted_by) VALUES (?, 'tester', ?, ?)").bind(target.id, now, admin.id).run();
      } else {
        await env.DB.prepare("DELETE FROM user_testing_roles WHERE user_id = ? AND role_key = 'tester'").bind(target.id).run();
      }
      return json({ ok: true, public_id: publicId, is_tester: body.grant ? 1 : 0 }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/admin/terminate") {
      const admin = await currentUser(request, env);
      const badgeTester = admin && admin.is_admin === 1 &&
        ["marrlow", "buildercat"].includes(String(admin.username || "").toLowerCase());
      if (!badgeTester) return json({ error: "Badge testing controls are restricted to Marrlow and BuilderCat administrator accounts." }, 403, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Enter a valid public player ID." }, 400, headers);
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? AND is_terminated = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      if (target.id === admin.id) return json({ error: "You cannot terminate your own account." }, 400, headers);
      const oldUsername = target.username;
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("INSERT OR IGNORE INTO username_history (user_id, username) VALUES (?, ?)")
        .bind(target.id, oldUsername).run();
      const replacement = "terminated_" + randomHex(4);
      await env.DB.prepare("UPDATE users SET username = ?, email = ?, is_terminated = 1, terminated_at = ? WHERE id = ?")
        .bind(replacement, replacement + "@terminated.infinitymetaverse.invalid", now, target.id).run();
      // Reserve every current and historical username for 30 days after permanent termination.
      await env.DB.prepare(
        "INSERT INTO username_reservations (username, reserved_until, reason) SELECT username, ?, 'permanent_termination' FROM (SELECT ? AS username UNION SELECT username FROM username_history WHERE user_id = ?) WHERE 1 ON CONFLICT(username) DO UPDATE SET reserved_until = excluded.reserved_until, reason = excluded.reason"
      ).bind(now + 30 * 24 * 60 * 60, oldUsername, target.id).run();
      return json({ ok: true, terminated: true, reserved_usernames: true, reservation_days: 30 }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/verification/self") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to change your verification status." }, 401, headers);
      await env.DB.prepare("UPDATE users SET is_verified = 0 WHERE id = ?").bind(user.id).run();
      return json({ ok: true, is_verified: 0 }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/admin/grant-infbux") {
      const admin = await currentUser(request, env);
      if (!admin || admin.is_admin !== 1) return json({ error: "Administrator access required." }, 403, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      const amount = parseInfBuxAmount(body?.amount);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Enter a valid player ID." }, 400, headers);
      if (amount === null || amount < 1n) {
        return json({ error: "Enter a whole-number grant between 1 and 10^46 InfBux." }, 400, headers);
      }
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? AND is_terminated = 0 AND is_permanently_banned = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found or account is permanently banned." }, 404, headers);
      await ensureWallet(env, target.id);
      const update = await changeWallet(env, target.id, amount);
      if (!update.ok) return json({ error: update.reason === "maximum" ? "This grant would exceed the maximum supported wallet balance." : update.reason === "migration_required" ? "The InfBux database upgrade must be applied before balances above 9 quadrillion can be granted." : "The wallet could not be updated. Please retry." }, 400, headers);
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(target.id).first();
      await env.DB.prepare("INSERT INTO moderation_logs (id, actor_id, target_id, action, reason, created_at) VALUES (?, ?, ?, 'grant_infbux', ?, ?)").bind(randomHex(16), admin.id, target.id, amount.toString(), Math.floor(Date.now() / 1000)).run();
      return json({ ok: true, public_id: publicId, username: target.username, granted: amount.toString(), balance: String(wallet?.balance || "0") }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/admin/reset-username") {
      const admin = await currentUser(request, env);
      if (!admin || admin.is_admin !== 1) return json({ error: "Administrator access required." }, 403, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Enter a valid player ID." }, 400, headers);
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? AND is_terminated = 0 AND is_permanently_banned = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found or account is unavailable." }, 404, headers);
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("DELETE FROM username_reservations WHERE reserved_until <= ?").bind(now).run();
      const username = "InfinityMetaVerse_User_" + publicId;
      await env.DB.prepare("INSERT OR IGNORE INTO username_history (user_id, username) VALUES (?, ?)").bind(target.id, target.username).run();
      const email = username.toLowerCase() + "@accounts.infinitymetaverse.invalid";
      try {
        await env.DB.prepare("UPDATE users SET username = ?, email = ?, is_verified = 0 WHERE id = ?").bind(username, email, target.id).run();
      } catch {
        return json({ error: "Username could not be assigned. The account was not changed." }, 409, headers);
      }
      return json({ ok: true, public_id: publicId, username, previous_username: target.username, is_verified: 0 }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/admin/player-action") {
      const admin = await currentUser(request, env);
      if (!admin || admin.is_admin !== 1) return json({ error: "Administrator access required." }, 403, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      const action = String(body?.action || "");
      const reason = String(body?.reason || "").trim().slice(0, 500);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Enter a valid player ID." }, 400, headers);
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? AND is_terminated = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      if (target.id === admin.id && action !== "verify" && action !== "unverify") return json({ error: "You cannot moderate your own account." }, 400, headers);
      const now = Math.floor(Date.now() / 1000);
      const record = async (kind, note = "") => env.DB.prepare(
        "INSERT INTO moderation_logs (id, actor_id, target_id, action, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(randomHex(16), admin.id, target.id, kind, note, now).run();
      if (action === "make_admin") {
        await env.DB.prepare("UPDATE users SET is_admin = 1 WHERE id = ?").bind(target.id).run();
        await record(action, reason);
      } else if (action === "verify" || action === "unverify") {
        await env.DB.prepare("UPDATE users SET is_verified = ? WHERE id = ?").bind(action === "verify" ? 1 : 0, target.id).run();
        await record(action, reason);
      } else if (action === "ban" || action === "permanently_ban") {
        const column = action === "ban" ? "is_banned" : "is_permanently_banned";
        await env.DB.prepare("UPDATE users SET " + column + " = 1 WHERE id = ?").bind(target.id).run();
        await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(target.id).run();
        await record(action, reason);
      } else if (action === "terminate") {
        await env.DB.prepare("INSERT OR IGNORE INTO username_history (user_id, username) VALUES (?, ?)").bind(target.id, target.username).run();
        const replacement = "terminated_" + randomHex(4);
        await env.DB.prepare("UPDATE users SET username = ?, email = ?, is_terminated = 1, terminated_at = ? WHERE id = ?")
          .bind(replacement, replacement + "@terminated.infinitymetaverse.invalid", now, target.id).run();
        await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(target.id).run();
        await env.DB.prepare("INSERT INTO username_reservations (username, reserved_until, reason) VALUES (?, ?, 'termination') ON CONFLICT(username) DO UPDATE SET reserved_until = excluded.reserved_until, reason = excluded.reason")
          .bind(target.username, now + 30 * 24 * 60 * 60).run();
        await record(action, reason);
      } else if (action === "permanently_terminate") {
        const replacement = "terminated_" + randomHex(8);
        await env.DB.prepare("INSERT INTO username_reservations (username, reserved_until, reason) VALUES (?, ?, 'permanent_termination') ON CONFLICT(username) DO UPDATE SET reserved_until = excluded.reserved_until, reason = excluded.reason")
          .bind(target.username, now + 30 * 24 * 60 * 60).run();
        await env.DB.prepare("INSERT INTO moderation_logs (id, actor_id, target_id, action, reason, created_at) VALUES (?, ?, ?, 'permanently_terminate', ?, ?)")
          .bind(randomHex(16), admin.id, target.id, reason, now).run();
        await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(target.id).run();
        await env.DB.prepare("DELETE FROM username_history WHERE user_id = ?").bind(target.id).run();
        await env.DB.prepare("DELETE FROM profiles WHERE user_id = ?").bind(target.id).run();
        await env.DB.prepare("DELETE FROM inventory WHERE user_id = ?").bind(target.id).run();
        await env.DB.prepare("DELETE FROM game_favourites WHERE user_id = ?").bind(target.id).run();
        await env.DB.prepare("DELETE FROM imv_wallets WHERE user_id = ?").bind(target.id).run();
        await env.DB.prepare("UPDATE users SET username = ?, email = ?, password_hash = ?, is_terminated = 1, is_permanently_banned = 1, is_permanently_terminated = 1, terminated_at = ? WHERE id = ?")
          .bind(replacement, replacement + "@terminated.infinitymetaverse.invalid", randomHex(16) + "$" + randomHex(64), now, target.id).run();
        return json({ ok: true, action, reserved_username: target.username, reservation_days: 30 }, 200, headers);
      } else if (action === "warn") {
        if (!reason) return json({ error: "Enter a warning message." }, 400, headers);
        await record(action, reason);
      } else {
        return json({ error: "Unknown moderation action." }, 400, headers);
      }
      return json({ ok: true, action, public_id: publicId }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/admin/premium-test") {
      const admin = await currentUser(request, env);
      const allowedAdmin = admin && admin.is_admin === 1 &&
        ["marrlow", "buildercat"].includes(String(admin.username || "").toLowerCase());
      if (!allowedAdmin) return json({ error: "Premium testing controls are restricted to Marrlow and BuilderCat administrator accounts." }, 403, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0 || typeof body?.is_premium !== "boolean") {
        return json({ error: "Enter a valid player ID and choose Grant or Revoke Premium." }, 400, headers);
      }
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? AND is_terminated = 0 AND is_permanently_banned = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found or account is unavailable." }, 404, headers);
      await env.DB.prepare("UPDATE users SET is_premium = ? WHERE id = ?").bind(body.is_premium ? 1 : 0, target.id).run();
      await env.DB.prepare(
        "INSERT INTO moderation_logs (id, actor_id, target_id, action, reason, created_at) VALUES (?, ?, ?, ?, '', ?)"
      ).bind(randomHex(16), admin.id, target.id, body.is_premium ? "premium_grant" : "premium_revoke", Math.floor(Date.now() / 1000)).run();
      return json({ ok: true, public_id: publicId, is_premium: body.is_premium }, 200, headers);
    }



    if (request.method === "POST" && url.pathname === "/api/admin/badges") {
      const admin = await currentUser(request, env);
      if (!admin || admin.is_admin !== 1) return json({ error: "Administrator access required." }, 403, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Enter a valid public player ID." }, 400, headers);
      const isAdmin = body?.is_admin;
      const isPremium = body?.is_premium;
      const isVerified = body?.is_verified;
      if (typeof isPremium === "boolean" &&
          !["marrlow", "buildercat"].includes(String(admin.username || "").toLowerCase())) {
        return json({ error: "Only Marrlow and BuilderCat can change Premium status." }, 403, headers);
      }
      if (typeof isAdmin !== "boolean" && typeof isPremium !== "boolean" && typeof isVerified !== "boolean") {
        return json({ error: "Choose an Administrator, Premium, or Verified badge change." }, 400, headers);
      }
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      if (typeof isAdmin === "boolean" && target.id === admin.id && !isAdmin) {
        return json({ error: "You cannot remove your own Administrator role here." }, 400, headers);
      }
      const updates = [];
      const values = [];
      if (typeof isAdmin === "boolean") { updates.push("is_admin = ?"); values.push(isAdmin ? 1 : 0); }
      if (typeof isPremium === "boolean") { updates.push("is_premium = ?"); values.push(isPremium ? 1 : 0); }
      if (typeof isVerified === "boolean") { updates.push("is_verified = ?"); values.push(isVerified ? 1 : 0); }
      values.push(target.id);
      await env.DB.prepare("UPDATE users SET " + updates.join(", ") + " WHERE id = ?").bind(...values).run();
      return json({ ok: true, public_id: publicId, is_admin: isAdmin, is_premium: isPremium, is_verified: isVerified }, 200, headers);
    }

    if (request.method === "GET" && url.pathname === "/api/games") {
      const result = await env.DB.prepare(
        "SELECT id, title, description, category, thumbnail_url, launch_path, created_at FROM games WHERE visibility = 'public' ORDER BY created_at DESC LIMIT 50"
      ).all();
      return json({ games: result.results || [] }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/games") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to publish a game." }, 401, headers);
      const body = await bodyJson(request);
      const title = String(body?.title || "").trim();
      const description = String(body?.description || "").trim();
      const category = String(body?.category || "adventure").toLowerCase();
      const visibility = String(body?.visibility || "public").toLowerCase();
      const launchPath = String(body?.launch_path || "").trim();
      if (title.length < 3 || title.length > 50) return json({ error: "Game title must be 3–50 characters." }, 400, headers);
      if (description.length > 500) return json({ error: "Description must be 500 characters or fewer." }, 400, headers);
      if (!["adventure", "social", "obby", "roleplay", "simulator", "other"].includes(category)) {
        return json({ error: "Choose a valid game category." }, 400, headers);
      }
      if (!["public", "private", "unlisted"].includes(visibility)) return json({ error: "Choose a valid visibility setting." }, 400, headers);
      if (launchPath && (!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.html$/.test(launchPath) || launchPath.includes(".."))) {
        return json({ error: "Game launch path must be a relative HTML page in this platform." }, 400, headers);
      }
      const id = randomHex(16);
      await env.DB.prepare(
        "INSERT INTO games (id, creator_id, title, description, category, launch_path, visibility) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(id, user.id, title, description, category, launchPath || null, visibility).run();
      return json({ ok: true, game: { id, title, description, category, launch_path: launchPath || null, visibility } }, 201, headers);
    }

    if (url.pathname === "/api/avatar/body" && request.method === "GET") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to view avatar upgrades." }, 401, headers);
      await ensureWallet(env, user.id);
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(user.id).first();
      const unlock = await env.DB.prepare("SELECT 1 AS unlocked FROM avatar_body_unlocks WHERE user_id = ? LIMIT 1").bind(user.id).first();
      return json({ balance: user.is_admin ? null : String(wallet?.balance || "0"), unlocked: Boolean(unlock) || user.is_admin === 1, admin_free: user.is_admin === 1, price: 250 }, 200, headers);
    }

    if (url.pathname === "/api/avatar/body/unlock" && request.method === "POST") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to unlock the detailed body." }, 401, headers);
      if (user.is_admin === 1) return json({ ok: true, unlocked: true, admin_free: true }, 200, headers);
      await env.DB.prepare("INSERT OR IGNORE INTO imv_wallets (user_id, balance) VALUES (?, 500)").bind(user.id).run();
      const inserted = await env.DB.prepare("INSERT OR IGNORE INTO avatar_body_unlocks (user_id) VALUES (?)").bind(user.id).run();
      if (!inserted.meta?.changes) return json({ ok: true, unlocked: true, already_owned: true }, 200, headers);
      const charged = await changeWallet(env, user.id, -250n);
      if (!charged.ok) {
        await env.DB.prepare("DELETE FROM avatar_body_unlocks WHERE user_id = ?").bind(user.id).run();
        const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(user.id).first();
        return json({ error: "You need 250 InfBux. Your current balance is " + String(wallet?.balance || "0") + ".", balance: String(wallet?.balance || "0") }, 400, headers);
      }
      const wallet = await env.DB.prepare("SELECT balance FROM imv_wallets WHERE user_id = ? LIMIT 1").bind(user.id).first();
      return json({ ok: true, unlocked: true, balance: String(wallet?.balance || "0") }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/premium/trial") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to start the free Premium trial." }, 401, headers);
      if (Number(user.is_premium) === 1) return json({ error: "Premium is already active on this account." }, 409, headers);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_premium_trials (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, started_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, is_active INTEGER NOT NULL DEFAULT 1)").run();
      const existing = await env.DB.prepare("SELECT user_id FROM user_premium_trials WHERE user_id = ? LIMIT 1").bind(user.id).first();
      if (existing) return json({ error: "This account has already used its free Premium trial." }, 409, headers);
      const now = Math.floor(Date.now() / 1000), expiresAt = now + 7 * 24 * 60 * 60;
      await env.DB.prepare("INSERT INTO user_premium_trials (user_id, started_at, expires_at, is_active) VALUES (?, ?, ?, 1)").bind(user.id, now, expiresAt).run();
      await env.DB.prepare("UPDATE users SET is_premium = 1 WHERE id = ?").bind(user.id).run();
      return json({ ok: true, is_premium: true, expires_at: expiresAt, infbux_granted: "0" }, 200, headers);
    }

    if (url.pathname === "/api/profile" && request.method === "GET") {
      await ensureProfileStatusColumn(env);
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to view your profile." }, 401, headers);
      await env.DB.prepare("INSERT OR IGNORE INTO profiles (user_id) VALUES (?)").bind(user.id).run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_theme_settings (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, theme_color TEXT NOT NULL DEFAULT '#335fff', updated_at INTEGER NOT NULL)").run();
      const profile = await env.DB.prepare(
        "SELECT display_name, description, status, avatar_color, avatar_config, social_links, created_at FROM profiles WHERE user_id = ? LIMIT 1"
      ).bind(user.id).first();
      const theme = await env.DB.prepare("SELECT theme_color FROM user_theme_settings WHERE user_id = ? LIMIT 1").bind(user.id).first();
      profile.theme_color = theme?.theme_color || null;
      if (String(user.username || "").toLowerCase() === "chatgpt" && profile) {
        profile.avatar_config = JSON.parse(CHATGPT_AVATAR_CONFIG);
      }
      return json({ user: { id: user.id, username: user.username, is_premium: user.is_premium }, profile }, 200, headers);
    }

    if (url.pathname === "/api/profile" && request.method === "PUT") {
      await ensureProfileStatusColumn(env);
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to edit your profile." }, 401, headers);
      const body = await bodyJson(request);
      const displayName = String(body?.display_name || "").trim();
      const description = String(body?.description || "").trim();
      const profileStatus = String(body?.status || "").trim();
      const avatarColor = String(body?.avatar_color || "#7657d9");
      const allowedSocialApps = ["instagram", "youtube", "tiktok", "x", "twitch"];
      const socialLinks = Array.isArray(body?.social_links) ? body.social_links : [];
      if (socialLinks.length > 6 || socialLinks.some(link => !link || !allowedSocialApps.includes(String(link.platform || "")) || !/^[A-Za-z0-9._-]{1,40}$/.test(String(link.handle || "").replace(/^@+/, "")))) return json({ error: "Social links must use a supported app and a valid username or handle. Custom URLs are not allowed." }, 400, headers);
      const socialLinksJson = JSON.stringify(socialLinks.map(link => ({ platform: String(link.platform), handle: String(link.handle).replace(/^@+/, "") })));
      // Profile-only edits must never reset the user's equipped avatar.
      const existingProfile = await env.DB.prepare(
        "SELECT avatar_config FROM profiles WHERE user_id = ? LIMIT 1"
      ).bind(user.id).first();
      const avatarConfig = body && Object.prototype.hasOwnProperty.call(body, "avatar_config")
        ? (typeof body.avatar_config === "string" ? body.avatar_config : JSON.stringify(body.avatar_config || {}))
        : (existingProfile?.avatar_config || "{}");
      if (avatarConfig.length > 4000) return json({ error: "Avatar settings are too large." }, 400, headers);
      let requestedAvatar;
      try { requestedAvatar = JSON.parse(avatarConfig); } catch { return json({ error: "Invalid avatar settings." }, 400, headers); }
      if (requestedAvatar.bodyDetail === "detailed" && user.is_admin !== 1) {
        const owned = await env.DB.prepare("SELECT 1 AS unlocked FROM avatar_body_unlocks WHERE user_id = ? LIMIT 1").bind(user.id).first();
        if (!owned) return json({ error: "Unlock the detailed body with InfBux before saving it." }, 403, headers);
      }
      try { const parsed = JSON.parse(avatarConfig); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(); } catch { return json({ error: "Invalid avatar settings." }, 400, headers); }
      if (displayName.length > 24) return json({ error: "Display name must be 24 characters or fewer." }, 400, headers);
      if (description.length > 160) return json({ error: "Description must be 160 characters or fewer." }, 400, headers);
      if (profileStatus.length > 160) return json({ error: "Status must be 160 characters or fewer." }, 400, headers);
      if (containsBlockedLanguage(displayName) || containsBlockedLanguage(description)) return json({ error: "Your display name and About Me cannot contain inappropriate language." }, 400, headers);
      if (containsReservedPlatformName(displayName)) return json({ error: "That display name is reserved for an official platform identity." }, 400, headers);
      if (!/^#[0-9a-fA-F]{6}$/.test(avatarColor)) return json({ error: "Choose a valid avatar color." }, 400, headers);
      const hasThemeColor = body && Object.prototype.hasOwnProperty.call(body, "theme_color");
      const themeColor = String(body?.theme_color || "");
      if (hasThemeColor && Number(user.is_premium) !== 1) return json({ error: "A Premium trial or membership is required to change your theme." }, 403, headers);
      if (hasThemeColor && !/^#[0-9a-fA-F]{6}$/.test(themeColor)) return json({ error: "Choose a valid theme colour." }, 400, headers);
      await env.DB.prepare(
        "INSERT INTO profiles (user_id, display_name, description, status, avatar_color, avatar_image, avatar_config, social_links, updated_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, unixepoch()) ON CONFLICT(user_id) DO UPDATE SET display_name = excluded.display_name, description = excluded.description, status = excluded.status, avatar_color = excluded.avatar_color, avatar_image = NULL, avatar_config = excluded.avatar_config, social_links = excluded.social_links, updated_at = unixepoch()"
      ).bind(user.id, displayName || null, description, profileStatus, avatarColor, avatarConfig, socialLinksJson).run();
      if (hasThemeColor) {
        await env.DB.prepare("INSERT INTO user_theme_settings (user_id, theme_color, updated_at) VALUES (?, ?, unixepoch()) ON CONFLICT(user_id) DO UPDATE SET theme_color = excluded.theme_color, updated_at = unixepoch()").bind(user.id, themeColor).run();
      }
      return json({ ok: true, profile: { display_name: displayName || null, description, status: profileStatus, avatar_color: avatarColor, theme_color: hasThemeColor ? themeColor : null, avatar_image: null, avatar_config: JSON.parse(avatarConfig), social_links: JSON.parse(socialLinksJson) } }, 200, headers);
    }

    if (url.pathname === "/api/friends" && request.method === "GET") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to view friends." }, 401, headers);
      const result = await env.DB.prepare(
        "SELECT f.requester_id, f.addressee_id, f.status, u.username AS other_username FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status <> 'blocked' ORDER BY f.created_at DESC LIMIT 100"
      ).bind(user.id, user.id, user.id).all();
      return json({ friends: result.results || [] }, 200, headers);
    }

    if (url.pathname === "/api/friends/request" && request.method === "POST") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to add friends." }, 401, headers);
      const body = await bodyJson(request);
      const username = String(body?.username || "").trim();
      if (!/^(?!.*_.*_)[A-Za-z0-9_]{3,20}$/.test(username)) return json({ error: "Enter a valid username." }, 400, headers);
      const target = await env.DB.prepare("SELECT id, is_platform_account FROM users WHERE lower(username) = lower(?) AND is_terminated = 0 LIMIT 1").bind(username).first();
      if (!target) return json({ error: "No account found with that username." }, 404, headers);
      if (Number(target.is_platform_account) === 1 && username.toLowerCase() !== "hacker") return json({ error: "This official guest account cannot receive friend requests." }, 403, headers);
      if (target.id === user.id) return json({ error: "You cannot add yourself." }, 400, headers);
      if (username.toLowerCase() === "hacker") {
        await env.DB.prepare(
          "INSERT OR IGNORE INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'accepted')"
        ).bind(user.id, target.id).run();
        await env.DB.prepare(
          "UPDATE friendships SET status = 'accepted' WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)"
        ).bind(user.id, target.id, target.id, user.id).run();
        return json({ ok: true, accepted: true }, 201, headers);
      }
      try {
        await env.DB.prepare(
          "INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'pending')"
        ).bind(user.id, target.id).run();
      } catch {
        return json({ error: "A friend request already exists or this connection is unavailable." }, 409, headers);
      }
      return json({ ok: true }, 201, headers);
    }

    if (url.pathname === "/api/friends/accept" && request.method === "POST") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to accept friend requests." }, 401, headers);
      const body = await bodyJson(request);
      const requesterId = String(body?.requester_id || "");
      if (!requesterId || requesterId.length > 64) return json({ error: "Invalid friend request." }, 400, headers);
      const result = await env.DB.prepare(
        "UPDATE friendships SET status = 'accepted' WHERE requester_id = ? AND addressee_id = ? AND status = 'pending'"
      ).bind(requesterId, user.id).run();
      if (!result.meta?.changes) return json({ error: "That pending request was not found." }, 404, headers);
      return json({ ok: true }, 200, headers);
    }


    if (request.method === "POST" && url.pathname === "/api/friends/remove") {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to unfriend players." }, 401, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Invalid player ID." }, 400, headers);
      const target = await env.DB.prepare("SELECT id FROM users WHERE public_id = ? AND is_terminated = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      if (target.id === user.id) return json({ error: "You cannot unfriend yourself." }, 400, headers);
      const result = await env.DB.prepare(
        "DELETE FROM friendships WHERE status = 'accepted' AND ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?))"
      ).bind(user.id, target.id, target.id, user.id).run();
      if (!result.meta?.changes) return json({ error: "You are not friends with this player." }, 404, headers);
      return json({ ok: true }, 200, headers);
    }

    if (request.method === "POST" && url.pathname === "/api/profile-view") {
      const viewer = await currentUser(request, env);
      if (!viewer) return json({ error: "Sign in to record profile views." }, 401, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Invalid profile." }, 400, headers);
      const target = await env.DB.prepare("SELECT id FROM users WHERE public_id = ? AND is_terminated = 0 LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      if (target.id !== viewer.id) {
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS profile_views (profile_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewed_at INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY (profile_user_id, viewer_user_id))").run();
        await env.DB.prepare("INSERT INTO profile_views (profile_user_id, viewer_user_id, viewed_at) VALUES (?, ?, unixepoch()) ON CONFLICT(profile_user_id, viewer_user_id) DO UPDATE SET viewed_at = unixepoch()").bind(target.id, viewer.id).run();
      }
      return json({ ok: true }, 200, headers);
    }

    if (request.method === "GET" && url.pathname === "/api/profile-viewers") {
      const viewer = await currentUser(request, env);
      if (!viewer) return json({ error: "Sign in to view your profile viewers." }, 401, headers);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS profile_views (profile_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewed_at INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY (profile_user_id, viewer_user_id))").run();
      const result = await env.DB.prepare(
        "SELECT u.public_id, u.username, u.is_admin, u.is_verified, u.is_premium, COALESCE(p.display_name, u.username) AS display_name, v.viewed_at FROM profile_views v JOIN users u ON u.id = v.viewer_user_id LEFT JOIN profiles p ON p.user_id = u.id WHERE v.profile_user_id = ? AND u.is_terminated = 0 ORDER BY v.viewed_at DESC LIMIT 100"
      ).bind(viewer.id).all();
      return json({ viewers: result.results || [] }, 200, headers);
    }

    if (request.method === "GET" && url.pathname === "/api/social") {
      const publicId = Number(url.searchParams.get("public_id"));
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Invalid player ID." }, 400, headers);
      const target = await env.DB.prepare("SELECT id, username FROM users WHERE public_id = ? LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);

      // Hacker automatically accepts every incoming friend request, including
      // requests that were already pending before this behavior was added.
      if (String(target.username || "").toLowerCase() === "hacker") {
        await env.DB.prepare(
          "UPDATE friendships SET status = 'accepted' WHERE addressee_id = ? AND status = 'pending'"
        ).bind(target.id).run();
      }

      const [friends, followers, following] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS total FROM friendships WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)").bind(target.id, target.id).first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM follows WHERE followed_id = ?").bind(target.id).first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM follows WHERE follower_id = ?").bind(target.id).first()
      ]);
      const viewer = await currentUser(request, env);
      let isFollowing = false;
      let friendStatus = "none";
      if (viewer) {
        const follow = await env.DB.prepare("SELECT 1 AS yes FROM follows WHERE follower_id = ? AND followed_id = ?").bind(viewer.id, target.id).first();
        isFollowing = Boolean(follow);
        if (viewer.id === target.id) friendStatus = "self";
        else {
          const friendship = await env.DB.prepare("SELECT requester_id, addressee_id, status FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?) LIMIT 1")
            .bind(viewer.id, target.id, target.id, viewer.id).first();
          if (friendship) friendStatus = friendship.status === "accepted" ? "friends" : (friendship.addressee_id === viewer.id ? "received" : "sent");
        }
      }
      return json({ counts: { friends: friends?.total || 0, followers: followers?.total || 0, following: following?.total || 0 }, is_following: isFollowing, friend_status: friendStatus }, 200, headers);
    }

    if (request.method === "POST" && (url.pathname === "/api/follow" || url.pathname === "/api/unfollow")) {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Sign in to follow players." }, 401, headers);
      const body = await bodyJson(request);
      const publicId = Number(body?.public_id);
      if (!Number.isSafeInteger(publicId) || publicId < 0) return json({ error: "Invalid player ID." }, 400, headers);
      const target = await env.DB.prepare("SELECT id FROM users WHERE public_id = ? LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      if (target.id === user.id) return json({ error: "You cannot follow yourself." }, 400, headers);
      if (url.pathname === "/api/follow") {
        await env.DB.prepare("INSERT OR IGNORE INTO follows (follower_id, followed_id) VALUES (?, ?)").bind(user.id, target.id).run();
        await env.DB.prepare(
          "UPDATE users SET is_verified = 1 WHERE id = ? AND is_admin = 1 AND EXISTS (SELECT 1 FROM follows f WHERE f.followed_id = users.id)"
        ).bind(target.id).run();
      } else {
        await env.DB.prepare("DELETE FROM follows WHERE follower_id = ? AND followed_id = ?").bind(user.id, target.id).run();
      }
      await autoVerifyEligibleUsers(env);
      return json({ ok: true }, 200, headers);
    }


    if (request.method === "GET" && url.pathname === "/api/social/list") {
      const publicId = Number(url.searchParams.get("public_id"));
      const type = String(url.searchParams.get("type") || "");
      if (!Number.isSafeInteger(publicId) || publicId < 0 || !["friends", "followers", "following"].includes(type)) {
        return json({ error: "Invalid social list request." }, 400, headers);
      }
      const now = Math.floor(Date.now() / 1000);
      const graceStart = now - 30 * 24 * 60 * 60;
      await env.DB.prepare("DELETE FROM users WHERE is_permanently_terminated = 1 AND terminated_at <= ?").bind(graceStart).run();
      await env.DB.prepare("DELETE FROM username_reservations WHERE reserved_until <= ?").bind(now).run();
      const target = await env.DB.prepare("SELECT id FROM users WHERE public_id = ? LIMIT 1").bind(publicId).first();
      if (!target) return json({ error: "Player not found." }, 404, headers);
      const displayName = "CASE WHEN u.is_permanently_terminated = 1 THEN 'InfinityMetaVerse_Users_#' || u.public_id ELSE u.username END";
      const fields = "u.public_id, " + displayName + " AS username, u.is_permanently_banned, u.is_permanently_terminated, " + displayName + " AS display_name, CASE WHEN u.is_permanently_terminated = 1 THEN '#bdbdbd' ELSE COALESCE(p.avatar_color, '#7657d9') END AS avatar_color";
      let result;
      if (type === "friends") {
        result = await env.DB.prepare(
          "SELECT " + fields + " FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END LEFT JOIN profiles p ON p.user_id = u.id WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status = 'accepted' AND (u.is_permanently_terminated = 0 OR u.terminated_at > ?) ORDER BY u.username COLLATE NOCASE LIMIT 100"
        ).bind(target.id, target.id, target.id, graceStart).all();
      } else if (type === "followers") {
        result = await env.DB.prepare(
          "SELECT " + fields + " FROM follows f JOIN users u ON u.id = f.follower_id LEFT JOIN profiles p ON p.user_id = u.id WHERE f.followed_id = ? AND u.is_permanently_terminated = 0 ORDER BY f.created_at DESC LIMIT 100"
        ).bind(target.id).all();
      } else {
        result = await env.DB.prepare(
          "SELECT " + fields + " FROM follows f JOIN users u ON u.id = f.followed_id LEFT JOIN profiles p ON p.user_id = u.id WHERE f.follower_id = ? AND (u.is_permanently_terminated = 0 OR u.terminated_at > ?) ORDER BY f.created_at DESC LIMIT 100"
        ).bind(target.id, graceStart).all();
      }
      return json({ players: result.results || [], type }, 200, headers);
    }


    // Private-testing Communities API. Pending communities are only visible to their owner and administrators.
    const communityUser = await currentUser(request, env);
    const communityStaff = communityUser && (Number(communityUser.is_admin) === 1 || Number(communityUser.is_tester) === 1);
    const communityPlayer = Boolean(communityUser);
    if (url.pathname === "/api/communities" || url.pathname.startsWith("/api/communities/") || /^\/api\/users\/\\d+\/communities$/.test(url.pathname)) {
      if (!communityPlayer) return json({ error: "Sign in to join a community." }, 401, headers);
      const isCommunityDetail = /^\/api\/communities\/[a-f0-9]+$/i.test(url.pathname);
      const isJoinAction = /^\/api\/communities\/[a-f0-9]+\/join$/i.test(url.pathname) && request.method === "POST";
      const isWallPost = /^\/api\/communities\/[a-f0-9]+\/wall$/i.test(url.pathname) && request.method === "POST";
      const isAnnouncementPost = /^\/api\/communities\/[a-f0-9]+\/announcements$/i.test(url.pathname) && request.method === "POST";
      const isNormalJoinOnly = !communityStaff && ((isCommunityDetail && request.method === "GET") || isJoinAction || isWallPost || isAnnouncementPost);
      if (!communityStaff && !isNormalJoinOnly) return json({ error: "During testing, normal players can only join approved communities using a community link." }, 403, headers);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS communities (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')), created_at INTEGER NOT NULL DEFAULT (unixepoch()), updated_at INTEGER NOT NULL DEFAULT (unixepoch()))").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS community_members (community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')), joined_at INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY (community_id, user_id))").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS community_verifications (community_id TEXT PRIMARY KEY REFERENCES communities(id) ON DELETE CASCADE, verified_at INTEGER NOT NULL, verified_by TEXT NOT NULL REFERENCES users(id))").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS community_announcements (id TEXT PRIMARY KEY, community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE, author_id TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS community_wall_posts (id TEXT PRIMARY KEY, community_id TEXT NOT NULL REFERENCES communities(id) ON DELETE CASCADE, author_id TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))").run();
      if (request.method === "GET" && /^\/api\/users\/\d+\/communities$/.test(url.pathname)) {
        const publicId = Number(url.pathname.match(/^\/api\/users\/(\d+)\/communities$/)[1]);
        const target = await env.DB.prepare("SELECT id FROM users WHERE public_id = ? AND is_terminated = 0 LIMIT 1").bind(publicId).first();
        if (!target) return json({ error: "Player not found." }, 404, headers);
        const result = await env.DB.prepare("SELECT c.id, c.name, c.description, c.status, c.created_at, COUNT(cm.user_id) AS member_count FROM community_members mine JOIN communities c ON c.id = mine.community_id LEFT JOIN community_members cm ON cm.community_id = c.id WHERE mine.user_id = ? AND c.status = 'approved' GROUP BY c.id ORDER BY c.created_at DESC").bind(target.id).all();
        return json({ communities: result.results || [] }, 200, headers);
      }
      if (request.method === "GET" && url.pathname === "/api/communities") {
        const result = await env.DB.prepare("SELECT c.id, c.name, c.description, c.status, c.created_at, COALESCE(p.display_name, u.username) AS owner_name, COUNT(DISTINCT cm.user_id) AS member_count, MAX(CASE WHEN mine.user_id = ? THEN 1 ELSE 0 END) AS is_member FROM communities c JOIN users u ON u.id = c.owner_id LEFT JOIN profiles p ON p.user_id = u.id LEFT JOIN community_members cm ON cm.community_id = c.id LEFT JOIN community_members mine ON mine.community_id = c.id AND mine.user_id = ? WHERE c.status = 'approved' OR c.owner_id = ? OR (? = 1 AND c.status = 'pending') GROUP BY c.id ORDER BY CASE c.status WHEN 'pending' THEN 0 ELSE 1 END, c.created_at DESC LIMIT 100").bind(communityUser.id, communityUser.id, communityUser.id, Number(communityUser.is_admin) === 1 ? 1 : 0).all();
        return json({ communities: result.results || [] }, 200, headers);
      }
      if (request.method === "POST" && url.pathname === "/api/communities") {
        const body = await bodyJson(request), name = String(body?.name || "").trim().replace(/\s+/g, " "), description = String(body?.description || "").trim();
        if (name.length < 3 || name.length > 30) return json({ error: "Community names must be 3–30 characters." }, 400, headers);
        if (description.length > 300) return json({ error: "Descriptions must be 300 characters or fewer." }, 400, headers);
        const duplicate = await env.DB.prepare("SELECT 1 AS found FROM communities WHERE lower(name) = lower(?) AND status <> 'rejected' LIMIT 1").bind(name).first();
        if (duplicate) return json({ error: "A community with that name already exists." }, 409, headers);
        const id = randomHex(16), now = Math.floor(Date.now() / 1000);
        await env.DB.prepare("INSERT INTO communities (id, owner_id, name, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?)").bind(id, communityUser.id, name, description, now, now).run();
        await env.DB.prepare("INSERT INTO community_members (community_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)").bind(id, communityUser.id, now).run();
        return json({ ok: true, community: { id, name, description, status: "pending", member_count: 1, is_member: 1 } }, 201, headers);
      }
      
      const postMatch = url.pathname.match(/^\/api\/communities\/([a-f0-9]+)\/(announcements|wall)$/i);
      if (postMatch && request.method === "POST") {
        const postCommunityId = postMatch[1], postType = postMatch[2];
        const target = await env.DB.prepare("SELECT id, owner_id, status FROM communities WHERE id = ? LIMIT 1").bind(postCommunityId).first();
        if (!target || target.status !== "approved") return json({ error: "Community not found." }, 404, headers);
        const membership = await env.DB.prepare("SELECT role FROM community_members WHERE community_id = ? AND user_id = ? LIMIT 1").bind(postCommunityId, communityUser.id).first();
        if (!membership) return json({ error: "Join this community before posting." }, 403, headers);
        if (postType === "announcements" && target.owner_id !== communityUser.id && !communityStaff) return json({ error: "Only the community owner or an administrator can publish announcements." }, 403, headers);
        const body = await bodyJson(request), message = String(body?.body || "").trim();
        if (!message || message.length > 2000) return json({ error: "Write a message of 1–2,000 characters." }, 400, headers);
        const table = postType === "announcements" ? "community_announcements" : "community_wall_posts";
        await env.DB.prepare("INSERT INTO " + table + " (id, community_id, author_id, body) VALUES (?, ?, ?, ?)").bind(randomHex(16), postCommunityId, communityUser.id, message).run();
        return json({ ok: true }, 201, headers);
      }
const match = url.pathname.match(/^\/api\/communities\/([a-f0-9]+)(?:\/(join|leave|moderate|verify))?$/i);
      if (match) {
        const id = match[1], action = match[2] || "";
        const c = await env.DB.prepare("SELECT c.id, c.owner_id, c.name, c.description, c.status, c.created_at, COALESCE(p.display_name, u.username) AS owner_name, CASE WHEN cv.community_id IS NULL THEN 0 ELSE 1 END AS is_verified FROM communities c JOIN users u ON u.id = c.owner_id LEFT JOIN profiles p ON p.user_id = u.id LEFT JOIN community_verifications cv ON cv.community_id = c.id WHERE c.id = ? LIMIT 1").bind(id).first();
        if (!c || c.status === "rejected") return json({ error: "Community not found." }, 404, headers);
        if (c.status === "pending" && c.owner_id !== communityUser.id && Number(communityUser.is_admin) !== 1) return json({ error: "This community is waiting for moderation." }, 404, headers);
        if (action === "join" && request.method === "POST") {
          if (c.status !== "approved") return json({ error: "This community is not approved for membership yet." }, 403, headers);
          await env.DB.prepare("INSERT OR IGNORE INTO community_members (community_id, user_id, role) VALUES (?, ?, 'member')").bind(id, communityUser.id).run();
          return json({ ok: true }, 200, headers);
        }
        if (action === "leave" && request.method === "POST") {
          if (c.owner_id === communityUser.id) return json({ error: "Owners cannot leave their own community." }, 400, headers);
          await env.DB.prepare("DELETE FROM community_members WHERE community_id = ? AND user_id = ?").bind(id, communityUser.id).run();
          return json({ ok: true }, 200, headers);
        }
        if (action === "verify" && request.method === "POST") {
          if (Number(communityUser.is_admin) !== 1) return json({ error: "Only administrators can verify communities." }, 403, headers);
          const body = await bodyJson(request);
          if (body?.verified === false) {
            await env.DB.prepare("DELETE FROM community_verifications WHERE community_id = ?").bind(id).run();
            return json({ ok: true, is_verified: false }, 200, headers);
          }
          await env.DB.prepare("INSERT INTO community_verifications (community_id, verified_at, verified_by) VALUES (?, ?, ?) ON CONFLICT(community_id) DO UPDATE SET verified_at = excluded.verified_at, verified_by = excluded.verified_by").bind(id, Math.floor(Date.now() / 1000), communityUser.id).run();
          return json({ ok: true, is_verified: true }, 200, headers);
        }
        if (action === "moderate" && request.method === "POST") {
          if (Number(communityUser.is_admin) !== 1) return json({ error: "Administrator access required." }, 403, headers);
          const body = await bodyJson(request), status = String(body?.status || "");
          if (!["approved","rejected"].includes(status)) return json({ error: "Choose Approve or Reject." }, 400, headers);
          await env.DB.prepare("UPDATE communities SET status = ?, updated_at = unixepoch() WHERE id = ?").bind(status, id).run();
          return json({ ok: true, status }, 200, headers);
        }
        if (request.method === "GET" && !action) {
          const [count, member, members, announcements, wallPosts] = await Promise.all([
            env.DB.prepare("SELECT COUNT(*) AS total FROM community_members WHERE community_id = ?").bind(id).first(),
            env.DB.prepare("SELECT 1 AS found FROM community_members WHERE community_id = ? AND user_id = ?").bind(id, communityUser.id).first(),
            env.DB.prepare("SELECT COALESCE(p.display_name, u.username) AS display_name, u.username, u.is_admin, u.is_verified, cm.role, cm.joined_at FROM community_members cm JOIN users u ON u.id = cm.user_id LEFT JOIN profiles p ON p.user_id = u.id WHERE cm.community_id = ? ORDER BY CASE cm.role WHEN 'owner' THEN 0 ELSE 1 END, cm.joined_at ASC LIMIT 100").bind(id).all(),
            env.DB.prepare("SELECT a.id,a.body,a.created_at,COALESCE(p.display_name,u.username) AS display_name,u.is_admin,u.is_verified FROM community_announcements a JOIN users u ON u.id=a.author_id LEFT JOIN profiles p ON p.user_id=u.id WHERE a.community_id=? ORDER BY a.created_at DESC LIMIT 50").bind(id).all(),
            env.DB.prepare("SELECT a.id,a.body,a.created_at,COALESCE(p.display_name,u.username) AS display_name,u.is_admin,u.is_verified FROM community_wall_posts a JOIN users u ON u.id=a.author_id LEFT JOIN profiles p ON p.user_id=u.id WHERE a.community_id=? ORDER BY a.created_at DESC LIMIT 100").bind(id).all()
          ]);
          return json({ community: { ...c, member_count: count?.total || 0, is_member: Boolean(member), can_leave: Boolean(communityStaff), members: members.results || [], announcements: announcements.results || [], wall_posts: wallPosts.results || [] } }, 200, headers);
        }
      }
    }

    return json({ error: "Not found" }, 404, headers);
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(Promise.all([rotateMoonProfile(env), ensureHackerAccount(env)]));
  }
};
