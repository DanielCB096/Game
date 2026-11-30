/**
 * Adaptador TikTok LIVE (opcional).
 *
 * Requiere instalar la librería no oficial:
 *   npm install tiktok-live-connector
 *
 * Es solo lectura: no inicia sesión, no envía mensajes y no usa cookies.
 * Puede dejar de funcionar si TikTok cambia su protocolo.
 */

function baseUser(d) {
  const u = d.user || {};
  const avatar = d.profilePictureUrl || u.profilePictureUrl ||
    d.avatarThumb?.urlList?.[0] || u.avatarThumb?.urlList?.[0] || "";
  return {
    id: String(d.userId ?? u.userId ?? "anon"),
    handle: String(d.uniqueId ?? u.uniqueId ?? "viewer"),
    nick: String(d.nickname ?? u.nickname ?? "Viewer"),
    avatar: String(avatar),
  };
}

function mapEvent(name, d) {
  if (name === "gift") {
    const details = d.giftDetails || d.gift || {};
    const user = baseUser(d);
    const repeatCount = Math.max(1, Number(d.repeatCount ?? 1));
    const giftId = String(d.giftId ?? details.giftId ?? details.id ?? "gift");
    let groupId = String(d.groupId ?? details.groupId ?? "");
    // Sin groupId, una racha se contaría varias veces. Se sintetiza una clave
    // estable; el bridge la reinicia cuando repeatCount vuelve a 1.
    if (!groupId && repeatCount > 1) groupId = `auto:${user.id}:${giftId}`;
    return {
      type: "gift",
      user,
      gift: {
        id: giftId,
        name: String(d.giftName ?? details.giftName ?? details.name ?? "Regalo"),
        // diamondCount es el valor por unidad; el bridge multiplica por el
        // delta de la racha cuando hay groupId.
        coins: Number(d.diamondCount ?? details.diamondCount ?? 0),
        count: 1,
        groupId,
        repeatCount,
        repeatEnd: !!(d.repeatEnd ?? true),
      },
      msgId: d.msgId || d.common?.msgId || "",
      ts: d.createTime || Date.now(),
    };
  }
  if (name === "chat") {
    return {
      type: "chat",
      user: baseUser(d),
      text: d.comment ?? d.content ?? "",
      msgId: d.msgId || "",
      ts: Date.now(),
    };
  }
  if (name === "like") {
    return {
      type: "like",
      user: baseUser(d),
      count: d.count ?? d.likeCount ?? 1,
      ts: Date.now(),
    };
  }
  return {
    type: name === "member" ? "join" : name,
    user: baseUser(d),
    ts: Date.now(),
  };
}

function errorText(e) {
  if (!e) return "error desconocido";
  if (typeof e === "string") return e;
  if (e.message) return String(e.message);
  if (e.error?.message) return String(e.error.message);
  try { return JSON.stringify(e); } catch { return String(e); }
}

export async function startTikTok({ username, onEvent, onStatus }) {
  let mod;
  try {
    mod = await import("tiktok-live-connector");
  } catch {
    onStatus({
      state: "missing",
      username,
      message: "Instala tiktok-live-connector: npm install tiktok-live-connector",
    });
    return null;
  }

  const Ctor = mod.TikTokLiveConnection || mod.WebcastPushConnection;
  if (!Ctor) {
    onStatus({
      state: "error",
      username,
      message: "La librería no exporta TikTokLiveConnection/WebcastPushConnection.",
    });
    return null;
  }

  const signApiKey = process.env.TIKTOK_SIGN_API_KEY || "";
  const connection = new Ctor(username, {
    processInitialData: false,
    enableExtendedGiftInfo: true,
    ...(signApiKey ? { signApiKey } : {}),
  });

  for (const name of ["gift", "chat", "like", "follow", "share", "member"]) {
    connection.on(name, (d) => {
      try { onEvent(mapEvent(name, d)); }
      catch (e) { console.error("[tiktok] evento inválido", name, e.message); }
    });
  }

  connection.on("connected", () => {
    onStatus({ state: "connected", username, message: "LIVE conectado en solo lectura." });
  });
  connection.on("disconnected", () => {
    onStatus({ state: "disconnected", username, message: "Conexión cerrada; se reintentará." });
    scheduleRetry();
  });
  connection.on("streamEnd", () => {
    onStatus({ state: "ended", username, message: "El LIVE terminó." });
    scheduleRetry();
  });
  connection.on("error", (e) => {
    lastError = errorText(e);
    onStatus({ state: "error", username, message: lastError });
  });

  let stopped = false;
  let retries = 0;
  let retryTimer = null;
  let connecting = false;
  let lastError = "";

  function scheduleRetry(delay) {
    if (stopped || retryTimer) return;
    retries += 1;
    const wait = delay ?? Math.min(60000, 2000 * Math.pow(2, Math.min(retries - 1, 5)));
    onStatus({
      state: "retrying", username,
      message: `Reintento ${retries} en ${Math.round(wait / 1000)} s.${lastError ? " · " + lastError : ""}`,
    });
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, wait);
  }

  async function connect() {
    if (stopped || connecting) return;
    connecting = true;
    onStatus({
      state: "connecting", username,
      message: signApiKey ? "Conectando al LIVE..." : "Conectando al LIVE (sin TIKTOK_SIGN_API_KEY)...",
    });
    try {
      const state = await connection.connect();
      retries = 0;
      lastError = "";
      onStatus({
        state: "connected", username,
        message: `LIVE conectado${state?.roomId ? " · sala " + state.roomId : ""}. Solo lectura.`,
      });
    } catch (e) {
      const msg = errorText(e);
      lastError = msg;
      const offline = e?.name === "UserOfflineError" || /offline|not live|isn't live|isn't online|not online|no est[áa] en vivo/i.test(msg);
      onStatus({ state: "error", username, message: msg });
      scheduleRetry(offline ? 60000 : undefined);
    } finally {
      connecting = false;
    }
  }

  await connect();

  return {
    stop() {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      try { connection.disconnect(); } catch { /* ya cerrada */ }
    },
  };
}
