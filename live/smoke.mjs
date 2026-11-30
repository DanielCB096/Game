/**
 * Smoke test del bridge.
 *
 *   node smoke.mjs
 *
 * Requiere el bridge arrancado. Usa un ledger temporal: termina con /reset,
 * así que no lo ejecutes en medio de un LIVE real.
 */
import { WebSocket } from "ws";
import net from "node:net";

const BASE = process.env.BRIDGE_URL || "http://127.0.0.1:8787";
const TOKEN = process.env.ADMIN_TOKEN || "";
let passed = 0;
let failed = 0;

function check(name, ok, detail) {
  if (ok) { passed++; console.log("ok   " + name); }
  else { failed++; console.log("FAIL " + name + (detail ? " → " + detail : "")); }
}

async function api(path, opts = {}) {
  const headers = { "content-type": "application/json", ...(opts.headers || {}) };
  if (TOKEN) headers["x-admin-token"] = TOKEN;
  const res = await fetch(BASE + path, { ...opts, headers });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

const user = (n) => ({
  id: "smoke-" + n, handle: n.toLowerCase(), nick: n, avatar: "",
});
const gift = (coins, extra = {}) => ({
  id: "smoke-gift", name: "Rosa", coins, count: 1, ...extra,
});

async function send(payload) {
  return api("/ingest", { method: "POST", body: JSON.stringify(payload) });
}

async function wsSnapshot(lastSeq) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(BASE.replace(/^http/, "ws") + "/ws", {
      headers: TOKEN ? { "x-admin-token": TOKEN } : {},
    });
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error("ws timeout")); }, 4000);
    ws.on("message", (buf) => {
      const msg = JSON.parse(buf.toString());
      if (msg.type === "hello") ws.send(JSON.stringify({ type: "hello", lastSeq }));
      if (msg.type === "snapshot") {
        clearTimeout(timer);
        ws.close();
        resolve(msg);
      }
    });
    ws.on("error", (e) => { clearTimeout(timer); reject(e); });
  });
}

async function wsRejected() {
  return new Promise((resolve) => {
    const ws = new WebSocket(BASE.replace(/^http/, "ws") + "/ws", {
      headers: { origin: "http://evil.example" },
    });
    const done = (rejected) => {
      clearTimeout(timer);
      try { ws.terminate(); } catch { /* ya cerrado */ }
      resolve(rejected);
    };
    const timer = setTimeout(() => done(false), 2000);
    ws.on("open", () => done(false));
    ws.on("error", () => done(true));
    ws.on("close", () => done(true));
  });
}

function rawHostStatus(host, path = "/health") {
  const { hostname, port } = new URL(BASE);
  return new Promise((resolve) => {
    const socket = net.connect(Number(port || 80), hostname, () => {
      socket.write(`GET ${path} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`);
    });
    let data = "";
    socket.setTimeout(3000);
    socket.on("data", (c) => { data += c.toString(); });
    socket.on("timeout", () => { socket.destroy(); resolve(0); });
    socket.on("error", () => resolve(0));
    socket.on("close", () => {
      const m = data.match(/^HTTP\/1\.1 (\d{3})/);
      resolve(m ? Number(m[1]) : 0);
    });
  });
}

/* ---------------------------------------------------------------- */
console.log("Bridge:", BASE);

const health = await api("/health");
check("health responde", health.status === 200 && health.body.ok === true);

await api("/reset", { method: "POST", body: "{}" });
const fresh = await api("/state");
check("reset deja el ledger vacío", fresh.body.lastSeq === 0 && fresh.body.users.length === 0);

const tiers = [
  { coins: 1, id: "T1" },
  { coins: 10, id: "T2" },
  { coins: 100, id: "T3" },
  { coins: 500, id: "T4" },
  { coins: 3000, id: "T5" },
];
for (const t of tiers) {
  const r = await send({
    type: "gift",
    user: user("Tier" + t.id),
    gift: gift(t.coins),
    msgId: "smoke-" + t.id,
  });
  check(`${t.coins} monedas → ${t.id}`,
    r.status === 200 && r.body.grant?.tier?.id === t.id,
    r.body.grant?.tier?.id || r.body.reason || r.status);
}

const state = await api("/state");
const top = state.body.users[0];
check("ranking ordenado por monedas", top?.coins === 3000 && top?.nick === "TierT5", JSON.stringify(top));

const dup = await send({
  type: "gift", user: user("TierT1"), gift: gift(1), msgId: "smoke-T1",
});
check("msgId duplicado rechazado", dup.status === 409 && dup.body.reason === "duplicate", dup.body.reason);

let lastStreak = null;
for (const n of [1, 2, 3]) {
  lastStreak = await send({
    type: "gift",
    user: user("Racha"),
    gift: gift(10, { groupId: "smoke-streak", repeatCount: n, repeatEnd: n === 3 }),
    msgId: "smoke-streak-" + n,
  });
}
check("racha acredita solo el delta", lastStreak.body.grant?.coins === 10 && lastStreak.body.grant?.totalCoins === 30,
  JSON.stringify(lastStreak.body.grant));

const stale = await send({
  type: "gift",
  user: user("Racha"),
  gift: gift(10, { groupId: "smoke-streak", repeatCount: 3 }),
  msgId: "smoke-streak-3b",
});
check("repeatCount repetido rechazado", stale.status === 409, stale.body.reason);

const evilIngest = await fetch(BASE + "/ingest", {
  method: "POST",
  headers: { "content-type": "application/json", origin: "http://evil.example" },
  body: JSON.stringify({ type: "gift", user: user("Evil"), gift: gift(3000), msgId: "evil" }),
});
check("POST cross-origin rechazado", evilIngest.status === 403, String(evilIngest.status));

const evilHost = await rawHostStatus("evil.example");
check("Host ajeno rechazado", evilHost === 403, String(evilHost));

const localHost = await rawHostStatus("localhost:8787");
check("Host local aceptado", localHost === 200, String(localHost));

check("WebSocket cross-origin rechazado", await wsRejected());

const snapAll = await wsSnapshot(0);
check("snapshot incluye usuarios y grants",
  snapAll.users.length >= 6 && snapAll.grants.length >= 8,
  `users=${snapAll.users.length} grants=${snapAll.grants.length}`);

const instanceofSeq = snapAll.grants[snapAll.grants.length - 2].seq;
const snapTail = await wsSnapshot(instanceofSeq);
check("hello(lastSeq) reenvía solo lo nuevo",
  snapTail.grants.every((g) => g.seq > instanceofSeq) && snapTail.grants.length === 1,
  `grants=${snapTail.grants.length}`);

const likes = await send({ type: "like", user: user("Like"), count: 25 });
check("like suma energía", likes.body.energy === 25, String(likes.body.energy));

const chat = await send({ type: "chat", user: user("Chat"), text: "!join", msgId: "smoke-chat" });
check("chat aceptado", chat.status === 200 && chat.body.type === "chat");

await api("/reset", { method: "POST", body: "{}" });

console.log(`\n${passed} ok, ${failed} fallos`);
process.exitCode = failed ? 1 : 0;
