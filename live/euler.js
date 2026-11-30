/**
 * Adaptador TikTok LIVE vía WebSocket gestionado de Euler Stream.
 *
 *   wss://ws.eulerstream.com?uniqueId=USUARIO&apiKey=CLAVE
 *
 * El plan Community incluye WebSockets; no requiere el endpoint de firma
 * que exige Business. Solo lectura: no envía mensajes ni usa cookies.
 */
import WebSocket from "ws";

const WS_BASE = process.env.EULER_WS || "wss://ws.eulerstream.com";

const GIFT_FALLBACK = {
  rosa: 1, rose: 1, tiktok: 1, gg: 1, corazón: 1, corazon: 1, heart: 1,
  "ice cream": 1, helado: 1, "finger heart": 5, "corazón con dedos": 5,
  "hat and mustache": 5, perfume: 20, confeti: 100, confetti: 100,
  "pistola de dinero": 500, "money gun": 500, universo: 3000, universe: 3000,
  león: 29999, lion: 29999,
};

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function mapUser(u = {}) {
  return {
    id: String(u.userId ?? u.id ?? "anon"),
    handle: String(u.uniqueId ?? "viewer"),
    nick: String(u.nickname ?? "Viewer"),
    avatar: String(u.profilePicture?.url?.[0] ?? u.avatarThumb?.urlList?.[0] ?? ""),
  };
}

function base(raw, type) {
  const d = raw.data || {};
  return {
    type,
    user: mapUser(d.user),
    msgId: d.common?.msgId || "",
    ts: num(d.common?.createTime, Date.now()),
  };
}

export function mapEulerMessage(raw) {
  const t = raw?.type;
  const d = raw?.data || {};

  if (t === "WebcastGiftMessage") {
    const ev = base(raw, "gift");
    const g = d.gift || d.giftDetails || {};
    const giftId = String(d.giftId ?? g.id ?? "gift");
    const repeatCount = Math.max(1, num(d.repeatCount, 1));
    let groupId = String(d.groupId ?? "");
    if (groupId === "0" || groupId === "undefined") groupId = "";
    if (!groupId && repeatCount > 1) groupId = `auto:${ev.user.id}:${giftId}`;
    const name = String(g.name ?? g.giftName ?? d.giftName ?? "Regalo");
    let coins = num(g.diamondCount ?? d.diamondCount ?? d.giftDetails?.diamondCount ?? g.cost ?? d.cost);
    if (!coins) coins = GIFT_FALLBACK[name.toLowerCase().trim()] || 0;
    if (!coins) {
      console.log("[live] regalo sin valor", JSON.stringify({
        giftId, name, giftKeys: Object.keys(g), dataKeys: Object.keys(d),
      }));
    }
    ev.gift = {
      id: giftId,
      name,
      coins,
      count: 1,
      groupId,
      repeatCount,
      repeatEnd: !!d.repeatEnd,
    };
    return ev;
  }

  if (t === "WebcastChatMessage") {
    const ev = base(raw, "chat");
    ev.text = String(d.comment ?? "");
    return ev;
  }

  if (t === "WebcastLikeMessage") {
    const ev = base(raw, "like");
    ev.count = Math.max(1, num(d.count, 1));
    return ev;
  }

  if (t === "WebcastMemberMessage") {
    return base(raw, "join");
  }

  if (t === "WebcastSocialMessage") {
    const ev = base(raw, "follow");
    if (num(d.shareType) > 0 || num(d.action) === 3) ev.type = "share";
    return ev;
  }

  return null;
}

export function startEuler({ username, apiKey, onEvent, onStatus }) {
  const user = String(username || "").replace(/^@/, "");
  let stopped = false;
  let retries = 0;
  let retryTimer = null;
  let pingTimer = null;
  let lastError = "";

  function status(s) {
    onStatus({ username: user, source: "euler", ...s });
  }

  function schedule(delay) {
    if (stopped || retryTimer) return;
    retries += 1;
    const wait = delay ?? Math.min(60000, 2000 * Math.pow(2, Math.min(retries - 1, 5)));
    status({
      state: "retrying",
      message: `Reintento ${retries} en ${Math.round(wait / 1000)} s.${lastError ? " · " + lastError : ""}`,
    });
    retryTimer = setTimeout(() => { retryTimer = null; connect(); }, wait);
  }

  function connect() {
    if (stopped) return;
    const url = `${WS_BASE}?uniqueId=${encodeURIComponent(user)}&apiKey=${encodeURIComponent(apiKey)}`;
    status({ state: "connecting", message: "Conectando al WebSocket de Euler..." });

    const ws = new WebSocket(url);
    let live = false;

    ws.on("open", () => {
      retries = 0;
      status({ state: "connecting", message: "Esperando datos de la sala..." });
      clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (ws.readyState === 1) ws.ping();
      }, 25000);
    });

    ws.on("message", (buf) => {
      let data;
      try { data = JSON.parse(buf.toString()); } catch { return; }

      const messages = Array.isArray(data.messages) ? data.messages : [data];
      for (const msg of messages) {
        if (msg.type === "workerInfo") continue;

        if (msg.type === "roomInfo") {
          const info = msg.data?.roomInfo || {};
          const room = msg.data?.user || {};
          if (info.isLive) {
            live = true;
            status({
              state: "connected",
              roomId: String(info.id || ""),
              title: String(info.title || ""),
              message: `LIVE conectado${info.title ? " · " + info.title : ""}${room.followers ? " · " + room.followers + " seguidores" : ""}`,
            });
          } else {
            lastError = "El LIVE no está activo.";
            status({ state: "offline", message: lastError });
          }
          continue;
        }

        if (msg.type === "tiktok.connect") continue;
        const ev = mapEulerMessage(msg);
        if (ev) {
          try { onEvent(ev); }
          catch (e) { console.error("[euler] evento inválido", msg.type, e.message); }
        }
      }
    });

    ws.on("error", (e) => {
      lastError = e?.message || "error de WebSocket";
      status({ state: "error", message: lastError });
    });

    ws.on("close", (code, reason) => {
      clearInterval(pingTimer);
      if (stopped) return;
      const why = reason?.toString() || `código ${code}`;
      if (!live) lastError = `Conexión cerrada (${why}).`;
      status({ state: "disconnected", message: `Conexión cerrada (${why}); se reintentará.` });
      schedule(live ? 5000 : 60000);
    });
  }

  connect();

  return {
    stop() {
      stopped = true;
      clearInterval(pingTimer);
      if (retryTimer) clearTimeout(retryTimer);
    },
  };
}
