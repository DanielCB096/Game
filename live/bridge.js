import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { resolveRoblox } from "./roblox.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* Carga live/.env si existe, sin dependencias. */
try {
  const lines = fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    if (!process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* sin .env */ }

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const TIKTOK_USERNAME = process.env.TIKTOK_USERNAME || "";
const TIKTOK_SIGN_API_KEY = process.env.TIKTOK_SIGN_API_KEY || "";

fs.mkdirSync(DATA_DIR, { recursive: true });

/* ------------------------------------------------------------------ */
/* Estado y ledger                                                     */
/* ------------------------------------------------------------------ */
const state = {
  v: 1,
  lastSeq: 0,
  users: {},
  grants: [],
  seen: {},
  groups: {},
  roblox: {},
  energy: 0,
  startedAt: Date.now(),
};
try {
  const raw = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  Object.assign(state, raw);
} catch { /* primera ejecución */ }
state.seen = state.seen || {};
state.groups = state.groups || {};
state.grants = state.grants || [];
state.roblox = state.roblox || {};

let saveTimer = null;
function saveSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const keys = Object.keys(state.seen);
      if (keys.length > 12000) {
        for (const k of keys.slice(0, keys.length - 10000)) delete state.seen[k];
      }
      const groups = Object.keys(state.groups);
      if (groups.length > 8000) {
        for (const k of groups.slice(0, groups.length - 6000)) delete state.groups[k];
      }
      if (state.grants.length > 500) state.grants = state.grants.slice(-500);
      fs.writeFileSync(STATE_FILE, JSON.stringify(state), "utf8");
    } catch (e) {
      console.error("[state] no se pudo guardar:", e.message);
    }
  }, 250);
}

/* ------------------------------------------------------------------ */
/* Tiers deterministas (sin azar pagado)                               */
/* ------------------------------------------------------------------ */
const TIERS = [
  { id: "T1", name: "Chispa", min: 1, color: "#8be9fd",
    effect: { kind: "spark", hpPct: 0.12, speedPct: 0.05, duration: 8 } },
  { id: "T2", name: "Impulso", min: 10, color: "#ffd166",
    effect: { kind: "shield", shieldPct: 0.25, atkMult: 1.15, duration: 10, dash: true } },
  { id: "T3", name: "Mutación", min: 100, color: "#c9a7ff",
    effect: { kind: "mutate", hpMult: 1.35, atkMult: 1.25, aoeEvery: 3, size: 1.3, maxStacks: 2 } },
  { id: "T4", name: "Cataclismo", min: 500, color: "#ff9d5c",
    effect: { kind: "cataclysm", reviveHpPct: 1.5, meteorPct: 0.3, cooldown: 15 } },
  { id: "T5", name: "Jefe", min: 3000, color: "#ff4d6d",
    effect: { kind: "boss", hpMult: 2.5, atkMult: 1.3, teamAtkPct: 0.2, duration: 20 } },
];

function tierFor(coins) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (coins >= TIERS[i].min) return TIERS[i];
  }
  return TIERS[0];
}

/* ------------------------------------------------------------------ */
/* Normalización y deduplicación                                       */
/* ------------------------------------------------------------------ */
function normalize(raw) {
  const type = String(raw.type || "gift").toLowerCase();
  const u = raw.user || {};
  const user = {
    id: String(u.id ?? raw.userId ?? "anon"),
    handle: String(u.handle ?? u.uniqueId ?? raw.handle ?? "viewer"),
    nick: String(u.nick ?? u.nickname ?? raw.nick ?? "Viewer").slice(0, 32),
    avatar: String(u.avatar ?? u.profilePictureUrl ?? raw.avatar ?? ""),
  };
  const g = raw.gift || {};
  const gift = {
    id: String(g.id ?? raw.giftId ?? "gift"),
    name: String(g.name ?? raw.giftName ?? "Regalo"),
    coins: Number(g.coins ?? g.diamondCount ?? raw.coins ?? 0),
    count: Math.max(1, Number(g.count ?? raw.count ?? 1)),
    groupId: String(g.groupId ?? raw.groupId ?? ""),
    repeatCount: Math.max(1, Number(g.repeatCount ?? raw.repeatCount ?? 1)),
    repeatEnd: !!(g.repeatEnd ?? raw.repeatEnd),
  };
  return {
    type, user, gift,
    text: String(raw.text ?? raw.comment ?? ""),
    msgId: raw.msgId || raw.eventId || "",
  };
}

const robloxCooldown = new Map();
const rbxImages = new Map();
const liveEvents = [];
let liveEventSeq = 0;
let lastRobloxPoll = 0;
const studioCommands = [];
let studioSeq = 0;
const rawEvents = [];
let lastStudioPoll = 0;
const studioLogs = [];
let studioReport = {};

function pushLive(kind, user, extra = {}) {
  if (!user || !user.id) return;
  liveEvents.push({
    id: ++liveEventSeq,
    kind,
    user: { id: String(user.id), handle: user.handle || "", nick: user.nick || "Viewer" },
    robloxUserId: state.roblox[user.id]?.id || "",
    ts: Date.now(),
    ...extra,
  });
  if (liveEvents.length > 200) liveEvents.shift();
}

async function linkRoblox(user, username) {
  const last = robloxCooldown.get(user.id) || 0;
  if (Date.now() - last < 15000) {
    broadcast({ type: "event", kind: "chat", user, text: "Espera 15 s para cambiar de avatar.", ts: Date.now() });
    return { ok: false, reason: "cooldown" };
  }
  robloxCooldown.set(user.id, Date.now());

  const r = await resolveRoblox(username);
  if (!r) {
    broadcast({ type: "event", kind: "chat", user, text: "No encontré ese usuario de Roblox.", ts: Date.now() });
    return { ok: false, reason: "not found" };
  }

  state.roblox[user.id] = { ...r, linkedAt: Date.now() };
  const keys = Object.keys(state.roblox);
  if (keys.length > 500) {
    for (const k of keys.slice(0, keys.length - 400)) delete state.roblox[k];
  }
  saveSoon();
  broadcast({ type: "roblox", user, roblox: state.roblox[user.id] });
  pushLive("roblox", user, { robloxUserId: r.id, robloxName: r.username });
  broadcast({ type: "event", kind: "chat", user, text: `Avatar de Roblox listo: ${r.displayName}`, ts: Date.now() });
  return { ok: true, roblox: r };
}

function ingest(raw) {
  const ev = normalize(raw);

  if (ev.type === "like") {
    const n = Math.max(1, Number(raw.count ?? 1));
    state.energy += n;
    broadcast({ type: "energy", energy: state.energy, ts: Date.now() });
    saveSoon();
    return { ok: true, type: "like", energy: state.energy };
  }

  if (ev.type !== "gift") {
    if (ev.type === "chat") {
      const m = ev.text.match(/^!rbx\s+@?([a-z0-9_]{3,20})\s*$/i);
      if (m) {
        // Solo se emite el evento "roblox" cuando el avatar ya está resuelto:
        // evita crear un avatar genérico y luego reemplazarlo (carrera de slots).
        linkRoblox(ev.user, m[1]).catch((e) => console.error("[roblox]", e.message));
        return { ok: true, type: "chat", linked: true };
      }
    }
    pushLive(ev.type, ev.user, { text: ev.text });
    broadcast({
      type: "event", kind: ev.type, user: ev.user,
      text: ev.text, ts: Date.now(),
    });
    return { ok: true, type: ev.type };
  }

  if (!Number.isFinite(ev.gift.coins) || ev.gift.coins <= 0) {
    return { ok: false, reason: "gift without coins" };
  }

  let coins;
  let key;
  if (ev.gift.groupId) {
    // repeatCount 1 siempre inicia racha: permite reutilizar el groupId
    // sintético entre rachas distintas del mismo regalo.
    const prev = ev.gift.repeatCount === 1 ? 0 : (state.groups[ev.gift.groupId] || 0);
    if (ev.gift.repeatCount <= prev) return { ok: false, reason: "stale streak" };
    coins = (ev.gift.repeatCount - prev) * ev.gift.coins;
    state.groups[ev.gift.groupId] = ev.gift.repeatCount;
    key = `${ev.user.id}:${ev.gift.id}:${ev.gift.groupId}:${ev.gift.repeatCount}`;
  } else {
    coins = ev.gift.coins * ev.gift.count;
    key = ev.msgId || crypto.createHash("sha1")
      .update(`${ev.user.id}|${ev.gift.id}|${coins}|${raw.ts || raw.timestamp || ""}`)
      .digest("hex");
  }

  if (state.seen[key]) return { ok: false, reason: "duplicate" };
  state.seen[key] = Date.now();

  const tier = tierFor(coins);
  const u = state.users[ev.user.id] || {
    id: ev.user.id, handle: ev.user.handle, nick: ev.user.nick,
    avatar: ev.user.avatar, coins: 0, lastSeen: 0, tier: "T1",
  };
  u.handle = ev.user.handle;
  u.nick = ev.user.nick;
  u.avatar = ev.user.avatar;
  u.coins += coins;
  u.lastSeen = Date.now();
  u.tier = tier.id;
  state.users[ev.user.id] = u;

  const grant = {
    type: "grant",
    seq: ++state.lastSeq,
    ts: Date.now(),
    user: { id: u.id, handle: u.handle, nick: u.nick, avatar: u.avatar },
    gift: { id: ev.gift.id, name: ev.gift.name, coins: ev.gift.coins, count: ev.gift.count },
    coins,
    totalCoins: u.coins,
    tier,
  };
  state.grants.push(grant);
  if (state.grants.length > 500) state.grants.shift();
  pushLive("gift", u, {
    gift: ev.gift.name, coins, totalCoins: u.coins, tier: tier.id,
  });
  broadcast(grant);
  saveSoon();
  return { ok: true, type: "grant", grant };
}

/* ------------------------------------------------------------------ */
/* WebSocket                                                          */
/* ------------------------------------------------------------------ */
const wss = new WebSocketServer({ noServer: true });

function broadcast(msg) {
  const data = JSON.stringify(msg);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(data);
  }
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.lastAck = 0;
  ws.on("pong", () => { ws.isAlive = true; });
  ws.on("error", () => {});
  ws.send(JSON.stringify({
    type: "hello", protocol: 1, server: "battle-mon-live",
    tiers: TIERS, ts: Date.now(),
  }));

  ws.on("message", (buf) => {
    let msg;
    try { msg = JSON.parse(buf.toString()); } catch { return; }
    if (msg.type === "hello") {
      const last = Number(msg.lastSeq || 0);
      const grants = state.grants.filter(g => g.seq > last);
      ws.send(JSON.stringify({
        type: "snapshot",
        lastSeq: state.lastSeq,
        users: Object.values(state.users),
        grants,
        energy: state.energy,
        roblox: state.roblox,
        tiers: TIERS,
        ts: Date.now(),
      }));
    } else if (msg.type === "ack") {
      ws.lastAck = Number(msg.seq || 0);
    } else if (msg.type === "ping") {
      ws.send(JSON.stringify({ type: "pong", ts: Date.now() }));
    }
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 15000).unref();

/* ------------------------------------------------------------------ */
/* HTTP                                                               */
/* ------------------------------------------------------------------ */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".lua": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function json(res, status, obj) {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  };
  const origin = sameOriginHeader(res.req);
  if (origin) headers["access-control-allow-origin"] = origin;
  res.writeHead(status, headers);
  res.end(JSON.stringify(obj));
}

/* Solo se aceptan peticiones del propio equipo: evita que una web
   cualquiera inyecte regalos o reinicie el ledger vía 127.0.0.1. */
const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);
const STRICT_LOCAL = LOOPBACK.has(HOST);

function hostOk(req) {
  if (!STRICT_LOCAL) return true;
  const host = String(req.headers.host || "").toLowerCase();
  const name = host.replace(/:\d+$/, "");
  return !host || LOOPBACK.has(name);
}

function sameOriginHeader(req) {
  const origin = req.headers.origin;
  if (!origin) return null;
  try {
    const u = new URL(origin);
    return u.host.toLowerCase() === String(req.headers.host || "").toLowerCase() ? origin : null;
  } catch {
    return null;
  }
}

function sameOrigin(req) {
  return !req.headers.origin || !!sameOriginHeader(req);
}

function serveFile(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, {
      "content-type": MIME[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(data);
  });
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > 1e6) { reject(new Error("body too large")); req.destroy(); }
      else chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); }
      catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}

function adminOk(req) {
  if (!ADMIN_TOKEN) return true;
  return req.headers["x-admin-token"] === ADMIN_TOKEN;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (!hostOk(req)) return json(res, 403, { ok: false, error: "host not allowed" });
  try {
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/overlay")) {
      return serveFile(res, path.join(__dirname, "overlay.html"));
    }
    if (req.method === "GET" && url.pathname === "/admin") {
      return serveFile(res, path.join(__dirname, "admin.html"));
    }
    if (req.method === "GET" && (url.pathname === "/game" || url.pathname === "/game/")) {
      return serveFile(res, path.join(__dirname, "..", "index.html"));
    }
    if (req.method === "GET" && url.pathname === "/game-auto") {
      return serveFile(res, path.join(__dirname, "game-auto.html"));
    }
    if (req.method === "GET" && url.pathname === "/dance") {
      return serveFile(res, path.join(__dirname, "dance.html"));
    }
    if (req.method === "GET" && url.pathname === "/music") {
      return serveFile(res, path.join(__dirname, "music.html"));
    }
    if (req.method === "POST" && url.pathname === "/studio/report") {
      const body = await readJson(req);
      studioReport = { ...body, ts: Date.now() };
      if (body.kind === "log" || body.kind === "error") {
        studioLogs.push(studioReport);
        if (studioLogs.length > 40) studioLogs.shift();
      }
      return json(res, 200, { ok: true });
    }
    if (req.method === "GET" && url.pathname === "/studio/report") {
      return json(res, 200, { ok: true, report: studioReport, logs: studioLogs });
    }
    if (req.method === "GET" && url.pathname === "/studio/next") {
      lastStudioPoll = Date.now();
      const since = Number(url.searchParams.get("since") || 0);
      return json(res, 200, {
        ok: true,
        commands: studioCommands.filter((c) => c.id > since),
        lastId: studioSeq,
      });
    }
    if (req.method === "POST" && url.pathname === "/studio/command") {
      const body = await readJson(req);
      const name = String(body.name || "");
      if (!["install", "play", "stop", "status"].includes(name)) {
        return json(res, 400, { ok: false, error: "comando no permitido" });
      }
      const cmd = { id: ++studioSeq, name, ts: Date.now() };
      studioCommands.push(cmd);
      if (studioCommands.length > 20) studioCommands.shift();
      if (studioCommands.length > 20) studioCommands.shift();
      return json(res, 200, { ok: true, command: cmd });
    }
    if (req.method === "GET" && url.pathname === "/roblox/queue") {
      lastRobloxPoll = Date.now();
      const since = Number(url.searchParams.get("since") || 0);
      const events = liveEvents.filter((e) => e.id > since);
      return json(res, 200, { ok: true, events, lastId: liveEventSeq });
    }
    if (req.method === "GET" && url.pathname === "/roblox/ClubServer.lua") {
      return serveFile(res, path.join(__dirname, "roblox", "ClubServer.lua"));
    }
    if (req.method === "GET" && url.pathname === "/roblox/CameraClient.lua") {
      return serveFile(res, path.join(__dirname, "roblox", "CameraClient.lua"));
    }
    if (req.method === "GET" && url.pathname === "/roblox/TikTokLiveStageServer.lua") {
      return serveFile(res, path.join(__dirname, "roblox", "TikTokLiveStageServer.lua"));
    }
    if (req.method === "GET" && url.pathname === "/roblox/TikTokStageClient.lua") {
      return serveFile(res, path.join(__dirname, "roblox", "TikTokStageClient.lua"));
    }
    if (req.method === "GET" && url.pathname === "/roblox/DanceEngineClient.lua") {
      return serveFile(res, path.join(__dirname, "roblox", "DanceEngineClient.lua"));
    }
    if (req.method === "GET" && url.pathname === "/rbx") {
      const src = url.searchParams.get("u") || "";
      let ok = false;
      try {
        const u = new URL(src);
        ok = u.protocol === "https:" && u.hostname.endsWith(".rbxcdn.com");
      } catch { ok = false; }
      if (!ok) return json(res, 400, { ok: false, error: "url no permitida" });

      const hit = rbxImages.get(src);
      if (hit && Date.now() - hit.at < 3600000) {
        res.writeHead(200, { "content-type": hit.type, "cache-control": "public, max-age=3600" });
        return res.end(hit.buf);
      }
      try {
        const r = await fetch(src, { signal: AbortSignal.timeout(5000) });
        if (!r.ok) return json(res, 502, { ok: false, error: "roblox " + r.status });
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 2 * 1024 * 1024) return json(res, 413, { ok: false, error: "imagen grande" });
        const type = r.headers.get("content-type") || "image/png";
        rbxImages.set(src, { at: Date.now(), type, buf });
        if (rbxImages.size > 200) {
          const first = rbxImages.keys().next().value;
          if (first) rbxImages.delete(first);
        }
        res.writeHead(200, { "content-type": type, "cache-control": "public, max-age=3600" });
        return res.end(buf);
      } catch {
        return json(res, 502, { ok: false, error: "no se pudo descargar" });
      }
    }
    if (req.method === "GET" && url.pathname === "/debug/events") {
      return json(res, 200, { ok: true, events: rawEvents });
    }
    if (req.method === "GET" && url.pathname === "/health") {
      return json(res, 200, {
        ok: true, lastSeq: state.lastSeq, users: Object.keys(state.users).length,
        energy: state.energy, tiktok: tiktokStatus,
        robloxPoll: lastRobloxPoll, robloxEvents: liveEventSeq,
        studioPoll: lastStudioPoll,
      });
    }
    if (req.method === "GET" && url.pathname === "/state") {
      const users = Object.values(state.users).sort((a, b) => b.coins - a.coins);
      return json(res, 200, {
        lastSeq: state.lastSeq, users, energy: state.energy,
        grants: state.grants.slice(-20), tiers: TIERS,
        roblox: state.roblox,
      });
    }
    if (req.method === "POST" && url.pathname === "/ingest") {
      if (!sameOrigin(req)) return json(res, 403, { ok: false, error: "cross-origin" });
      if (!adminOk(req)) return json(res, 403, { ok: false, error: "forbidden" });
      const body = await readJson(req);
      const result = ingest(body);
      return json(res, result.ok ? 200 : 409, result);
    }
    if (req.method === "POST" && url.pathname === "/reset") {
      if (!sameOrigin(req)) return json(res, 403, { ok: false, error: "cross-origin" });
      if (!adminOk(req)) return json(res, 403, { ok: false, error: "forbidden" });
      state.lastSeq = 0; state.users = {}; state.grants = [];
      state.seen = {}; state.groups = {}; state.energy = 0;
      state.startedAt = Date.now();
      saveSoon();
      broadcast({ type: "reset", ts: Date.now() });
      return json(res, 200, { ok: true });
    }
    if (req.method === "OPTIONS") {
      const origin = sameOriginHeader(req);
      if (!origin) return json(res, 403, { ok: false, error: "cross-origin" });
      res.writeHead(204, {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "GET,POST,OPTIONS",
        "access-control-allow-headers": "content-type,x-admin-token",
        "vary": "origin",
      });
      return res.end();
    }
    return json(res, 404, { ok: false, error: "not found" });
  } catch (e) {
    return json(res, 400, { ok: false, error: e.message });
  }
});

server.on("upgrade", (req, socket, head) => {
  if (!req.url || !req.url.startsWith("/ws")) { socket.destroy(); return; }
  const origin = req.headers.origin;
  if (origin) {
    let ok = false;
    try { ok = new URL(origin).host.toLowerCase() === String(req.headers.host || "").toLowerCase(); }
    catch { ok = false; }
    if (!ok) { socket.destroy(); return; }
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});

/* ------------------------------------------------------------------ */
/* Adaptador TikTok                                                   */
/* ------------------------------------------------------------------ */
let tiktokStatus = {
  state: TIKTOK_USERNAME ? "starting" : "off",
  username: TIKTOK_USERNAME || null,
  message: TIKTOK_USERNAME
    ? "Iniciando adaptador..."
    : "Define TIKTOK_USERNAME para conectar.",
};

function startAdapter() {
  if (!TIKTOK_USERNAME) return;
  if (TIKTOK_SIGN_API_KEY) {
    import("./euler.js")
      .then(({ startEuler }) => startEuler({
        username: TIKTOK_USERNAME,
        apiKey: TIKTOK_SIGN_API_KEY,
        onEvent: (raw) => {
          rawEvents.push({ ts: Date.now(), type: raw.type || "", text: String(raw.text ?? raw.comment ?? "").slice(0, 80), user: raw.user?.nick || raw.user?.uniqueId || "" });
          if (rawEvents.length > 50) rawEvents.shift();
          const r = ingest(raw);
          if (!r.ok && r.reason !== "stale streak") console.log("[live]", r.reason, raw.type || "");
        },
        onStatus: (s) => { tiktokStatus = s; console.log("[live]", s.state, s.message || ""); },
      }))
      .catch((e) => {
        tiktokStatus = { state: "error", username: TIKTOK_USERNAME, message: e.message };
        console.error("[live] no se pudo iniciar Euler:", e.message);
      });
    return;
  }
  import("./tiktok.js")
    .then(({ startTikTok }) => startTikTok({
      username: TIKTOK_USERNAME,
      onEvent: (raw) => {
        const r = ingest(raw);
        if (!r.ok && r.reason !== "stale streak") console.log("[live]", r.reason, raw.type || "");
      },
      onStatus: (s) => { tiktokStatus = s; console.log("[live]", s.state, s.message || ""); },
    }))
    .catch((e) => {
      tiktokStatus = { state: "error", username: TIKTOK_USERNAME, message: e.message };
      console.error("[live] adaptador no disponible:", e.message);
    });
}

startAdapter();

server.listen(PORT, HOST, () => {
  console.log(`[bridge] http://${HOST}:${PORT}`);
  console.log(`[bridge] overlay http://${HOST}:${PORT}/overlay  |  admin http://${HOST}:${PORT}/admin`);
  console.log(`[bridge] juego   http://${HOST}:${PORT}/game`);
  console.log(`[bridge] ws      ws://${HOST}:${PORT}/ws`);
  console.log(`[bridge] ledger  ${STATE_FILE}`);
});
