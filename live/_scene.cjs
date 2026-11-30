const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const WebSocket = require("ws");
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.APPDATA, "obs-studio", "plugin_config", "obs-websocket", "config.json"), "utf8"));
const ws = new WebSocket(`ws://127.0.0.1:${cfg.server_port || 4455}`);
let id = 0; const pending = new Map();
function req(t, d = {}) {
  return new Promise((res, rej) => {
    const requestId = String(++id); pending.set(requestId, { res, rej });
    ws.send(JSON.stringify({ op: 6, d: { requestType: t, requestId, requestData: d } }));
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
ws.on("message", async (buf) => {
  const m = JSON.parse(buf.toString());
  if (m.op === 0) {
    const a = m.d.authentication;
    const secret = crypto.createHash("sha256").update(cfg.server_password + a.salt).digest("base64");
    const auth = crypto.createHash("sha256").update(secret + a.challenge).digest("base64");
    ws.send(JSON.stringify({ op: 1, d: { rpcVersion: 1, authentication: auth } }));
  } else if (m.op === 2) {
    try {
      const mode = process.argv[2] || "status";
      let vc = await req("GetVirtualCamStatus");
      if (mode === "on" && !vc.outputActive) { await req("StartVirtualCam"); await sleep(1200); vc = await req("GetVirtualCamStatus"); }
      if (mode === "off" && vc.outputActive) { await req("StopVirtualCam"); await sleep(800); vc = await req("GetVirtualCamStatus"); }
      const scene = await req("GetCurrentProgramScene");
      const rec = await req("GetRecordStatus");
      console.log(JSON.stringify({ virtualCam: vc.outputActive, scene: scene.currentProgramSceneName, recording: rec.outputActive }, null, 2));
    } catch (e) { console.error("ERR", e.message); }
    finally { ws.close(); }
  } else if (m.op === 7) {
    const p = pending.get(m.d.requestId); if (!p) return; pending.delete(m.d.requestId);
    if (m.d.requestStatus?.result === false) p.rej(new Error(m.d.requestStatus.comment || "fail"));
    else p.res(m.d.responseData || {});
  }
});
ws.on("error", (e) => { console.error(e.message); process.exit(1); });
