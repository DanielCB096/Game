/**
 * Simulador de eventos para probar el bridge sin TikTok.
 *
 *   node simulator.js [eventos] [delayMs]
 *
 * Por defecto: 12 eventos, 350 ms entre ellos.
 */
const BASE = process.env.BRIDGE_URL || "http://127.0.0.1:8787";
const total = Math.max(1, Number(process.argv[2] || 12));
const delay = Math.max(0, Number(process.argv[3] || 350));

const USERS = ["Ana", "Luis", "Mara", "Diego", "Sofi", "Kai", "Nora", "Iker"];
const GIFTS = [
  { coins: 1, name: "Rosa" },
  { coins: 1, name: "GG" },
  { coins: 10, name: "Corazón" },
  { coins: 100, name: "Confeti" },
  { coins: 500, name: "Pistola de dinero" },
  { coins: 3000, name: "Universo" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function user() {
  const nick = pick(USERS);
  return {
    id: "sim-" + nick.toLowerCase(),
    handle: nick.toLowerCase(),
    nick,
    avatar: "",
  };
}

async function send(payload) {
  const res = await fetch(BASE + "/ingest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json().catch(() => ({}));
}

for (let i = 0; i < total; i++) {
  const r = Math.random();
  if (r < 0.12) {
    const u = user();
    const text = pick(["!join", "vamos", "apoya a Ana", "1"]);
    const out = await send({ type: "chat", user: u, text, msgId: "chat-" + Date.now() + "-" + i });
    console.log(`chat ${u.nick}: ${text}`, out.ok ? "ok" : out.reason || out.error);
  } else if (r < 0.22) {
    const u = user();
    const out = await send({ type: "like", user: u, count: 10 });
    console.log(`like ${u.nick}`, out.ok ? "ok" : out.reason || out.error);
  } else {
    const u = user();
    const g = pick(GIFTS);
    const out = await send({
      type: "gift",
      user: u,
      gift: { id: "sim-" + g.name, name: g.name, coins: g.coins, count: 1 },
      msgId: "sim-" + Date.now() + "-" + i,
    });
    console.log(
      `gift ${u.nick} ${g.name} (${g.coins})`,
      out.ok ? `seq ${out.grant?.seq} ${out.grant?.tier?.id}` : out.reason || out.error
    );
  }
  await sleep(delay);
}

console.log("Simulación terminada. Abre /overlay o /admin para verlo.");
