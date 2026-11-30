# Battle Mon LIVE · contrato

Versión de protocolo: **1**. Bridge local en `ws://127.0.0.1:8787/ws`.

## 1. HTTP

| Método | Ruta | Uso |
|---|---|---|
| GET | `/overlay` | Overlay para OBS (transparente) |
| GET | `/admin` | Panel de operador y simulador |
| GET | `/game` | Sirve `../index.html` (el juego) |
| GET | `/health` | Estado del bridge y de TikTok |
| GET | `/state` | Usuarios, ranking, últimos grants |
| POST | `/ingest` | Inyecta un evento (admin / adaptador) |
| POST | `/reset` | Borra ledger, secuencias y usuarios |

`ADMIN_TOKEN` opcional: si está definido, `/ingest` y `/reset` exigen `x-admin-token`.

El servidor solo escucha en `127.0.0.1` y rechaza peticiones con `Host` ajeno (protección contra DNS rebinding) y `POST`/WebSocket con `Origin` distinto al del propio bridge. Así, una web abierta en el mismo equipo no puede inyectar regalos ni leer el panel.

### Evento de entrada

```json
{
  "type": "gift",
  "user": { "id": "123", "handle": "ana", "nick": "Ana", "avatar": "" },
  "gift": {
    "id": "rose",
    "name": "Rosa",
    "coins": 1,
    "count": 1,
    "groupId": "opcional",
    "repeatCount": 1,
    "repeatEnd": true
  },
  "msgId": "msg-123"
}
```

Tipos: `gift`, `chat`, `like`, `follow`, `share`, `join`.

## 2. WebSocket

### Servidor → cliente

```json
{ "type": "hello", "protocol": 1, "server": "battle-mon-live", "tiers": [...] }
```

Tras `hello` del cliente:

```json
{
  "type": "snapshot",
  "lastSeq": 42,
  "users": [{ "id": "123", "nick": "Ana", "coins": 100, "tier": "T3" }],
  "grants": [ ... ],
  "energy": 240,
  "tiers": [ ... ]
}
```

Grant nuevo:

```json
{
  "type": "grant",
  "seq": 43,
  "ts": 1790000000000,
  "user": { "id": "123", "handle": "ana", "nick": "Ana" },
  "gift": { "id": "rose", "name": "Rosa", "coins": 1, "count": 1 },
  "coins": 1,
  "totalCoins": 101,
  "tier": {
    "id": "T2", "name": "Impulso", "min": 10, "color": "#ffd166",
    "effect": { "kind": "shield", "shieldPct": 0.25, "atkMult": 1.15, "duration": 10 }
  }
}
```

Otros: `{ "type": "energy", "energy": 250 }`, `{ "type": "event", "kind": "chat", "user": {...}, "text": "..." }`, `{ "type": "reset" }`.

### Cliente → servidor

```json
{ "type": "hello", "lastSeq": 42 }
{ "type": "ack", "seq": 43 }
{ "type": "ping" }
```

- `hello` devuelve el snapshot y los grants con `seq > lastSeq`.
- `ack` confirma la secuencia aplicada; si el juego se recarga, vuelve a pedir desde la última.
- El cliente guarda `lastSeq` en `localStorage` (`battlemon-live-lastseq`), de modo que recargar el juego no vuelve a aplicar regalos ya usados. `storageKey: null` lo desactiva.
- `reset` limpia el estado en el servidor y el ranking en el overlay.
- El servidor hace ping cada 15 s; el cliente reconecta con backoff.

## 3. Deduplicación

- Regalos con racha: se acredita **solo el delta** de `repeatCount` por `groupId`.
- Clave idempotente: `userId:giftId:groupId:repeatCount`, o `msgId` si existe.
- Un `msgId` repetido se descarta. El ledger guarda las últimas 10.000 claves.

## 4. Tiers

| Tier | Monedas | Efecto inicial |
|---|---:|---|
| T1 Chispa | 1–9 | +12 % PV y +5 % velocidad (8 s) |
| T2 Impulso | 10–99 | Escudo 25 %, +15 % ATK (10 s), dash |
| T3 Mutación | 100–499 | +35 % PV, +25 % ATK, AoE cada 3 golpes |
| T4 Cataclismo | 500–2999 | Revive al 150 % o meteoro al 30 % |
| T5 Jefe | 3000+ | PV ×2,5, ATK ×1,3, equipo +20 % (20 s) |

Los efectos son **deterministas**: no hay azar pagado.

## 5. Integración con el juego

`live/live-client.js` ya implementa la conexión. El juego solo necesita:

```js
const live = BattleMonLive.create({
  onGrant(grant) {
    // grant.tier.effect → aplicar al usuario grant.user.id
  },
  onSnapshot(snap) {
    // reconstruir usuarios y ranking
  },
});
```

No se ha modificado `index.html` todavía. La integración visual y de combate es la siguiente fase.
