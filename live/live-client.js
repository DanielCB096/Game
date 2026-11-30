/**
 * Cliente de LIVE para Battle Mon.
 *
 * No modifica el juego por sí solo. Se incluye en el futuro como:
 *   <script src="/live/live-client.js"></script>
 *   const live = BattleMonLive.create({ onGrant: (g) => aplicarRegalo(g) });
 *
 * El juego debe usar los grants para aplicar efectos; el cliente solo
 * entrega eventos ordenados y confirma la secuencia.
 */
(function (global) {
  "use strict";

  function create(options) {
    const opts = options || {};
    const url = opts.url || (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host + "/ws";
    let ws = null;
    let retry = 0;
    let closed = false;
    const storageKey = opts.storageKey === null ? null : (opts.storageKey || "battlemon-live-lastseq");
    function loadSeq() {
      if (!storageKey || typeof localStorage === "undefined") return 0;
      try { return Number(localStorage.getItem(storageKey) || 0) || 0; } catch { return 0; }
    }
    function saveSeq(n) {
      if (!storageKey || typeof localStorage === "undefined") return;
      try { localStorage.setItem(storageKey, String(n)); } catch { /* modo privado */ }
    }
    let lastSeq = Number(opts.lastSeq || loadSeq() || 0);
    const handlers = {
      grant: opts.onGrant || function () {},
      snapshot: opts.onSnapshot || function () {},
      event: opts.onEvent || function () {},
      energy: opts.onEnergy || function () {},
      status: opts.onStatus || function () {},
    };

    function connect() {
      if (closed) return;
      ws = new WebSocket(url);
      ws.onopen = function () {
        retry = 0;
        handlers.status({ state: "connected", url: url });
        ws.send(JSON.stringify({ type: "hello", lastSeq: lastSeq }));
      };
      ws.onmessage = function (ev) {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.type === "hello") {
          handlers.status({ state: "hello", protocol: msg.protocol, tiers: msg.tiers });
        } else if (msg.type === "snapshot") {
          lastSeq = Math.max(lastSeq, Number(msg.lastSeq || 0));
          saveSeq(lastSeq);
          handlers.snapshot(msg);
          for (const grant of msg.grants || []) handlers.grant(grant);
          if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: "ack", seq: lastSeq }));
        } else if (msg.type === "grant") {
          lastSeq = Math.max(lastSeq, Number(msg.seq || 0));
          saveSeq(lastSeq);
          handlers.grant(msg);
          if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: "ack", seq: lastSeq }));
        } else if (msg.type === "energy") {
          handlers.energy(msg);
        } else if (msg.type === "event") {
          handlers.event(msg);
        } else if (msg.type === "reset") {
          lastSeq = 0;
          saveSeq(0);
          handlers.snapshot({ lastSeq: 0, users: [], grants: [], energy: 0 });
        }
      };
      ws.onclose = function () {
        handlers.status({ state: "disconnected", retry: retry });
        retry += 1;
        const wait = Math.min(8000, 500 + retry * 500);
        setTimeout(connect, wait);
      };
      ws.onerror = function () {
        try { ws.close(); } catch { /* ignore */ }
      };
    }

    connect();
    return {
      close: function () { closed = true; if (ws) ws.close(); },
      get lastSeq() { return lastSeq; },
      setLastSeq: function (seq) { lastSeq = Number(seq || 0); },
    };
  }

  global.BattleMonLive = { create: create };
})(typeof window !== "undefined" ? window : globalThis);
