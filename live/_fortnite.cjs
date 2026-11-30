// Crea la escena vertical de Fortnite en OBS (1080x1920) sin tocar la de Roblox.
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

const SCENE = "Fortnite Vertical";
const OVERLAY = "file:///" + path.join(__dirname, "fortnite-overlay.html").replace(/\\/g, "/");

async function ensureScene() {
  const { scenes } = await req("GetSceneList");
  if (!scenes.some((s) => s.sceneName === SCENE)) {
    await req("CreateScene", { sceneName: SCENE });
    console.log("escena creada");
  }
}

async function ensureInput(name, kind, settings) {
  const { inputs } = await req("GetInputList");
  if (inputs.some((i) => i.inputName === name)) {
    await req("SetInputSettings", { inputName: name, inputSettings: settings, overlay: true });
    return false;
  }
  await req("CreateInput", { sceneName: SCENE, inputName: name, inputKind: kind, inputSettings: settings, sceneItemEnabled: false });
  return true;
}

async function itemId(name) {
  const { sceneItems } = await req("GetSceneItemList", { sceneName: SCENE });
  const it = sceneItems.find((s) => s.sourceName === name);
  return it ? it.sceneItemId : null;
}

async function place(name, t) {
  const sid = await itemId(name);
  if (!sid) return;
  await req("SetSceneItemTransform", { sceneName: SCENE, sceneItemId: sid, sceneItemTransform: t });
  await req("SetSceneItemEnabled", { sceneName: SCENE, sceneItemId: sid, sceneItemEnabled: true });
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
      await ensureScene();

      // 1. Fondo: segunda captura del juego, ampliada y desenfocada.
      const createdBg = await ensureInput("FN · Fondo", "window_capture", { method: 2, cursor: false });
      // 2. Juego limpio.
      const createdGame = await ensureInput("FN · Juego", "window_capture", { method: 2, cursor: false });
      // 3. Overlay gráfico.
      await ensureInput("FN · Overlay", "browser_source", {
        url: OVERLAY, width: 1080, height: 1920, shutdown: false, restart_when_active: false, reroute_audio: false,
      });

      // Elegir la ventana de Fortnite.
      await sleep(800);
      const props = await req("GetInputPropertiesListPropertyItems", { inputName: "FN · Juego", propertyName: "window" });
      const fort = (props.propertyItems || []).find((i) => /fortnite/i.test(i.itemName) || /fortnite/i.test(i.itemValue));
      if (!fort) {
        console.log("AVISO: no encontré la ventana de Fortnite. Ábrelo y vuelve a ejecutar.");
      } else {
        console.log("ventana:", fort.itemName);
        await req("SetInputSettings", { inputName: "FN · Juego", inputSettings: { window: fort.itemValue, method: 2, cursor: false }, overlay: true });
        await req("SetInputSettings", { inputName: "FN · Fondo", inputSettings: { window: fort.itemValue, method: 2, cursor: false }, overlay: true });
      }

      // Desenfoque + oscurecido del fondo.
      const filters = await req("GetSourceFilterList", { sourceName: "FN · Fondo" }).catch(() => ({ filters: [] }));
      if (!filters.filters.some((f) => f.filterName === "Blur")) {
        await req("CreateSourceFilter", { sourceName: "FN · Fondo", filterName: "Blur", filterKind: "blur_filter", filterSettings: { blur_radius: 26 } }).catch(() => {});
      }
      if (!filters.filters.some((f) => f.filterName === "Oscurecer")) {
        await req("CreateSourceFilter", { sourceName: "FN · Fondo", filterName: "Oscurecer", filterKind: "color_filter_v2", filterSettings: { brightness: -0.35, contrast: 0.05, saturation: 0.1 } }).catch(() => {});
      }

      // Fondo a pantalla completa (cover 1080x1920 desde 1920x1080 -> escala 1.778 y centrado)
      await place("FN · Fondo", {
        positionX: -1167, positionY: 0, alignment: 5, scaleX: 1.778, scaleY: 1.778, boundsType: "OBS_BOUNDS_NONE",
      });
      // Juego: 1080x607.5 centrado a la altura del marco (y=500)
      await place("FN · Juego", {
        positionX: 0, positionY: 500, alignment: 5, scaleX: 0.5625, scaleY: 0.5625, boundsType: "OBS_BOUNDS_NONE",
      });
      // Overlay encima
      await place("FN · Overlay", {
        positionX: 0, positionY: 0, alignment: 5, scaleX: 1, scaleY: 1, boundsType: "OBS_BOUNDS_NONE",
      });

      // Orden: fondo abajo, juego, overlay arriba.
      const sidBg = await itemId("FN · Fondo");
      const sidGame = await itemId("FN · Juego");
      const sidOv = await itemId("FN · Overlay");
      await req("SetSceneItemIndex", { sceneName: SCENE, sceneItemId: sidBg, sceneItemIndex: 0 });
      await req("SetSceneItemIndex", { sceneName: SCENE, sceneItemId: sidGame, sceneItemIndex: 1 });
      await req("SetSceneItemIndex", { sceneName: SCENE, sceneItemId: sidOv, sceneItemIndex: 2 });

      await req("SetCurrentProgramScene", { sceneName: SCENE });

      // Audio para el juego (OBS graba/gestiona; TikTok captura el escritorio).
      await req("SetInputMute", { inputName: "Audio del escritorio", inputMuted: false }).catch(() => {});
      await req("SetInputMute", { inputName: "Mic/Aux", inputMuted: false }).catch(() => {});

      console.log("escena lista:", SCENE);
    } catch (e) {
      console.error("ERR", e.message);
      process.exitCode = 1;
    } finally {
      ws.close();
    }
  } else if (m.op === 7) {
    const p = pending.get(m.d.requestId);
    if (!p) return;
    pending.delete(m.d.requestId);
    if (m.d.requestStatus?.result === false) p.rej(new Error(m.d.requestStatus.comment || "fail"));
    else p.res(m.d.responseData || {});
  }
});
ws.on("error", (e) => { console.error(e.message); process.exit(1); });
