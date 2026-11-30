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

const SCENE = "Battle Mon LIVE";
const ROB = 5;
const WIN = "Place1 - Roblox Studio:Qt5159QWindowIcon:RobloxStudioBeta.exe";

// El cursor se dibuja en la captura de ventana: lo sacamos de Studio antes de capturar.
try {
  require("child_process").execSync(
    'powershell -NoProfile -Command "Add-Type -TypeDefinition \'using System;using System.Runtime.InteropServices;public class Cur{[DllImport(\\"user32.dll\\")]public static extern bool SetCursorPos(int x,int y);}\'; [Cur]::SetCursorPos(4,1074)"',
    { stdio: "ignore" }
  );
} catch {}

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
      const items = await req("GetSceneItemList", { sceneName: SCENE });
      for (const item of items.sceneItems) {
        const hide = ["BM · Overlay", "BM · Baile", "BM · Juego"].includes(item.sourceName);
        if (hide && item.sceneItemEnabled) {
          await req("SetSceneItemEnabled", { sceneName: SCENE, sceneItemId: item.sceneItemId, sceneItemEnabled: false });
        }
      }
      await req("SetSceneItemIndex", { sceneName: SCENE, sceneItemId: ROB, sceneItemIndex: 1 });
      const scale = 1080 / 372;
      await req("SetSceneItemTransform", {
        sceneName: SCENE, sceneItemId: ROB,
        sceneItemTransform: {
          positionX: 0, positionY: 0, alignment: 5,
          scaleX: scale, scaleY: scale,
          cropLeft: 956, cropTop: 134, cropRight: 592, cropBottom: 219,
          boundsType: "OBS_BOUNDS_NONE",
        },
      });
      await new Promise((r) => setTimeout(r, 1200));
      const shot = await req("GetSourceScreenshot", {
        sourceName: SCENE, imageFormat: "png",
        imageWidth: 1080, imageHeight: 1920, imageCompressionQuality: 85,
      });
      fs.writeFileSync(path.join(__dirname, "vertical-test.png"), Buffer.from(shot.imageData.split(",")[1], "base64"));
      console.log("ok");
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
