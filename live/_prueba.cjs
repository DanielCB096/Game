// Prueba funcional E2E del LIVE: comentario -> avatar, !rbx -> avatar real, regalo -> tier.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const WebSocket = require("ws");

const cfg = JSON.parse(fs.readFileSync(path.join(process.env.APPDATA, "obs-studio", "plugin_config", "obs-websocket", "config.json"), "utf8"));
const ws = new WebSocket(`ws://127.0.0.1:${cfg.server_port || 4455}`);
let id = 0;
const pending = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function req(requestType, requestData = {}) {
  return new Promise((res, rej) => {
    const requestId = String(++id);
    pending.set(requestId, { res, rej });
    ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } }));
  });
}

const SCENE = "Battle Mon LIVE";
const WIN = "Place1 - Roblox Studio:Qt5159QWindowIcon:RobloxStudioBeta.exe";
const OUT = (n) => path.join(__dirname, n);

async function shot(name) {
  const s = await req("GetSourceScreenshot", {
    sourceName: SCENE, imageFormat: "png", imageWidth: 1080, imageHeight: 1920, imageCompressionQuality: 90,
  });
  fs.writeFileSync(OUT(name), Buffer.from(s.imageData.split(",")[1], "base64"));
  console.log("frame", name);
}

async function send(body) {
  const r = await fetch("http://127.0.0.1:8787/ingest", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  console.log("ingest", body.type, body.text || body.gift?.name || "", r.status, JSON.stringify(j));
  return j;
}

const t = Date.now();

ws.on("message", async (buf) => {
  const m = JSON.parse(buf.toString());
  if (m.op === 0) {
    const a = m.d.authentication;
    const secret = crypto.createHash("sha256").update(cfg.server_password + a.salt).digest("base64");
    const auth = crypto.createHash("sha256").update(secret + a.challenge).digest("base64");
    ws.send(JSON.stringify({ op: 1, d: { rpcVersion: 1, authentication: auth } }));
  } else if (m.op === 2) {
    try {
      await req("SetInputSettings", {
        inputName: "BM · Roblox",
        inputSettings: { window: WIN, method: 2, cursor: false },
        overlay: true,
      });
      await req("SetSceneItemIndex", { sceneName: SCENE, sceneItemId: 5, sceneItemIndex: 1 });
      const scale = 1080 / 372;
      await req("SetSceneItemTransform", {
        sceneName: SCENE, sceneItemId: 5,
        sceneItemTransform: {
          positionX: 0, positionY: 0, alignment: 5, scaleX: scale, scaleY: scale,
          cropLeft: 956, cropTop: 134, cropRight: 592, cropBottom: 219, boundsType: "OBS_BOUNDS_NONE",
        },
      });
      await sleep(1200);
      await shot("p0-antes.png");

      await send({ type: "chat", user: { id: `fn-andrea-${t}`, handle: "andrea", nick: "Andrea" }, text: "hola, entro a bailar", msgId: `fn-c-${t}` });
      await sleep(3500);
      await shot("p1-chat.png");

      await send({ type: "chat", user: { id: `fn-asimo-${t}`, handle: "asimo", nick: "Asimo" }, text: "!rbx asimo3089", msgId: `fn-s-${t}` });
      await sleep(8000);
      await shot("p2-rbx.png");

      await send({ type: "gift", user: { id: `fn-mega-${t}`, handle: "megafan", nick: "MegaFan" }, gift: { id: "corona", name: "Corona", coins: 3000, count: 1 }, msgId: `fn-g-${t}` });
      await sleep(4000);
      await shot("p3-gift.png");

      const h = await (await fetch("http://127.0.0.1:8787/health")).json();
      console.log("health", JSON.stringify(h));
      console.log("listo");
    } catch (e) { console.error("ERR", e && (e.stack || e.message || String(e))); process.exitCode = 1; }
    finally { ws.close(); }
  } else if (m.op === 7) {
    const p = pending.get(m.d.requestId);
    if (!p) return;
    pending.delete(m.d.requestId);
    if (m.d.requestStatus?.result === false) p.rej(new Error(m.d.requestStatus.comment || "fail"));
    else p.res(m.d.responseData || {});
  }
});
ws.on("error", (e) => { console.error(e.message); process.exit(1); });
