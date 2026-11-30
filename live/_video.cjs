// Graba 12 s del LIVE vertical mientras llegan eventos reales al bridge.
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
async function send(body) {
  const r = await fetch("http://127.0.0.1:8787/ingest", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  console.log("ingest", body.type, r.status);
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
      const st = await req("GetRecordStatus");
      if (st.outputActive) await req("StopRecord");
      const dir = path.join(__dirname, "recordings");
      fs.mkdirSync(dir, { recursive: true });
      await req("SetProfileParameter", { parameterCategory: "SimpleOutput", parameterName: "FilePath", parameterValue: dir });
      await sleep(400);
      await req("StartRecord");
      await sleep(1500);

      await send({ type: "gift", user: { id: `vid-gift-${t}`, handle: "superfan", nick: "SuperFan" }, gift: { id: "corona", name: "Corona", coins: 500, count: 1 }, msgId: `vg-${t}` });
      await sleep(3000);
      await send({ type: "chat", user: { id: `vid-rbx-${t}`, handle: "nuevo", nick: "Nuevo" }, text: "!rbx builderman", msgId: `vr-${t}` });
      await sleep(3500);
      await send({ type: "like", user: { id: `vid-like-${t}`, handle: "liker", nick: "Liker" }, count: 120, msgId: `vl-${t}` });
      await sleep(2500);

      const stop = await req("StopRecord");
      const out = stop.outputPath;
      fs.copyFileSync(out, path.join(__dirname, "prueba-live.mp4"));
      console.log("video", out);
    } catch (e) { console.error("ERR", e && (e.stack || e.message)); process.exitCode = 1; }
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
