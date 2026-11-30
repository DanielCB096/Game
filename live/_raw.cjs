const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const WebSocket = require("ws");
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.APPDATA, "obs-studio", "plugin_config", "obs-websocket", "config.json"), "utf8"));
const ws = new WebSocket(`ws://127.0.0.1:${cfg.server_port || 4455}`);
let id = 0;
const pending = new Map();
function req(requestType, requestData = {}) {
  return new Promise((res, rej) => {
    const requestId = String(++id);
    pending.set(requestId, { res, rej });
    ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } }));
  });
}
ws.on("message", async (buf) => {
  const m = JSON.parse(buf.toString());
  if (m.op === 0) {
    const a = m.d.authentication;
    const secret = crypto.createHash("sha256").update(cfg.server_password + a.salt).digest("base64");
    const auth = crypto.createHash("sha256").update(secret + a.challenge).digest("base64");
    ws.send(JSON.stringify({ op: 1, d: { rpcVersion: 1, authentication: auth } }));
  } else if (m.op === 2) {
    try {
      const s = await req("GetSourceScreenshot", { sourceName: process.argv[2] || "BM · Roblox", imageFormat: "png" });
      const buf = Buffer.from(s.imageData.split(",")[1], "base64");
      const out = path.join(__dirname, process.argv[3] || "raw.png");
      fs.writeFileSync(out, buf);
      console.log("raw", out, buf.length);
    } catch (e) { console.error(e.message); process.exitCode = 1; }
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
