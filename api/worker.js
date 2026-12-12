const ALLOWED_ORIGIN = "https://infinitymetaverse.xxmilocatsxx.workers.dev";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const PBKDF2_ITERATIONS = 310000;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

function cors(origin) {
  if (origin !== ALLOWED_ORIGIN) return {};
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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
  const row = await env.DB.prepare(
    "SELECT users.id, users.username, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ? LIMIT 1"
  ).bind(tokenHash, now).first();
  return row || null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }

    if (request.method === "GET" && url.pathname === "/") {
      return json({
        name: "InfinityMetaVerse API",
        status: "online",
        databaseBinding: Boolean(env.DB)
      });
    }

    if (!env.DB) return json({ error: "Database is not configured." }, 500, headers);
    if (origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);

    if (request.method === "POST" && url.pathname === "/api/register") {
      const body = await bodyJson(request);
      const username = String(body?.username || "").trim();
      const email = String(body?.email || "").trim().toLowerCase();
      const password = String(body?.password || "");

      if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
        return json({ error: "Username must be 3–20 characters using letters, numbers, or underscores." }, 400, headers);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return json({ error: "Enter a valid email address." }, 400, headers);
      }
      if (password.length < 10 || password.length > 128) {
        return json({ error: "Password must be between 10 and 128 characters." }, 400, headers);
      }

      const salt = randomHex(16);
      const storedHash = salt + "$" + await passwordHash(password, salt);
      const id = randomHex(16);

      try {
        await env.DB.prepare(
          "INSERT INTO users (id, username, email, password_hash) VALUES (?, ?, ?, ?)"
        ).bind(id, username, email, storedHash).run();
      } catch {
        return json({ error: "That username or email may already be registered." }, 409, headers);
      }

      const token = await createSession(env, id);
      return json({ ok: true, user: { id, username, email } }, 201, {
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
        "SELECT id, username, email, password_hash FROM users WHERE email = ? OR username = ? LIMIT 1"
      ).bind(identifier.toLowerCase(), identifier).first();

      if (!user || !String(user.password_hash).includes("$")) {
        return json({ error: "Incorrect username/email or password." }, 401, headers);
      }

      const [salt, savedHash] = user.password_hash.split("$");
      const candidate = await passwordHash(password, salt);
      if (candidate !== savedHash) return json({ error: "Incorrect username/email or password." }, 401, headers);

      const token = await createSession(env, user.id);
      return json({ ok: true, user: { id: user.id, username: user.username, email: user.email } }, 200, {
        ...headers,
        "Set-Cookie": sessionCookie(token, SESSION_SECONDS)
      });
    }

    if (request.method === "GET" && url.pathname === "/api/me") {
      const user = await currentUser(request, env);
      if (!user) return json({ user: null }, 200, headers);
      return json({ user }, 200, headers);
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

    return json({ error: "Not found" }, 404, headers);
  }
};
