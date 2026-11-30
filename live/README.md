# Battle Mon LIVE · MVP

Bridge local para conectar Battle Mon con eventos de TikTok LIVE. **No modifica el juego**: sirve para validar la tubería, el ledger y el overlay antes de integrar los regalos en el combate.

## Requisitos

- Node.js 20 o superior (probado con 24).
- Windows: usa `npm.cmd` si PowerShell bloquea `npm.ps1`.
- OBS Studio para el overlay (opcional en la primera prueba).

## Arranque

```powershell
cd live
npm.cmd install
npm.cmd start
```

Abre:

- Panel de operador: <http://127.0.0.1:8787/admin>
- Overlay para OBS: <http://127.0.0.1:8787/overlay>
- Juego servido por el bridge: <http://127.0.0.1:8787/game>
- Salud: <http://127.0.0.1:8787/health>

En el panel puedes simular T1–T5, comentarios y likes, y reiniciar el ledger. El overlay se actualiza por WebSocket y muestra el ranking que persiste en el bridge.

## Prueba automática

Con el bridge arrancado, en otra terminal:

```powershell
npm.cmd run smoke
```

Comprueba 19 cosas: tiers T1–T5, ranking, deduplicación por `msgId`, rachas por delta, rechazo de peticiones de otro origen, snapshot con `hello{lastSeq}`, energía por likes y chat. **Reinicia el ledger al terminar**, así que no lo corras en medio de un LIVE.

## Simulador por consola

```powershell
node simulator.js 20 300
```

20 eventos, 300 ms entre ellos. También puedes usar `BRIDGE_URL` si cambias el puerto.

## Conectar TikTok (solo lectura)

El bridge usa el **WebSocket gestionado de Euler Stream** cuando hay `TIKTOK_SIGN_API_KEY`. El plan Community es gratis (25 conexiones simultáneas) y entrega regalos, comentarios y likes en JSON; no hace falta el endpoint de firma que exige Business.

1. Crea una clave gratuita en <https://www.eulerstream.com> y guárdala en `live/.env`:

```
TIKTOK_USERNAME=danielcb0096
TIKTOK_SIGN_API_KEY=tu-clave
```

2. Arranca:

```powershell
npm.cmd start
```

El bridge leerá regalos, comentarios, likes, follows y shares. No inicia sesión, no envía mensajes y no usa cookies. Si no estás en vivo, `/health` mostrará el estado y reintentará; al empezar el LIVE se conecta solo.

Si no hay clave, intenta el adaptador de `tiktok-live-connector`; su ruta de firma puede exigir plan Business de Euler, así que la vía recomendada es la clave con el WebSocket gestionado.

> **Riesgo:** ambas vías son ingeniería inversa, no una API oficial de TikTok. Pueden romperse cuando TikTok cambie el protocolo y su uso está sujeto a los términos de TikTok. Úsalo solo con tu propia sala, en solo lectura, y revisa las políticas de LIVE antes de monetizar.

## OBS

- Fuente de navegador: `http://127.0.0.1:8787/overlay`
- Resolución: 1080×1920 si el LIVE es vertical; si es horizontal, 1920×1080.
- Activa “Controlar audio vía OBS” si añades sonido.
- Para el juego: `http://127.0.0.1:8787/game` (control manual) o `http://127.0.0.1:8787/game-auto` (inicia el combate y repite con “Revancha”).

## Protocolo

- [`protocol.md`](protocol.md): mensajes WebSocket, grants, deduplicación, tiers.
- [`INTEGRACION.md`](INTEGRACION.md): cómo pasar de este MVP a donantes con criatura, sin tocar la simulación.
- [`OBS.md`](OBS.md): escena 1080×1920 para OBS, recorte del juego y rutas para TikTok LIVE.
- [`dance.html`](dance.html): pista de baile con avatares y nombres de quienes comentan o donan.
- [`live-client.js`](live-client.js): cliente listo para inyectar en el juego.
- [`bridge.js`](bridge.js): servidor HTTP + WebSocket + ledger.
- [`tiktok.js`](tiktok.js): adaptador opcional con reintentos.
- [`simulator.js`](simulator.js): generador de eventos.
- [`smoke.mjs`](smoke.mjs): prueba automática del bridge.

## Regalos y comentarios

- El valor en monedas sale de `diamondCount`. Si Euler no lo incluye (pasa con algunos regalos), `euler.js` usa una tabla por nombre: Rosa 1, Confeti 100, Pistola 500, Universo 3000, etc. Amplíala si tu chat usa otros.
- Las rachas se acreditan por delta y los eventos repetidos se descartan.
- Los comentarios se reciben y se difunden por WebSocket. El overlay principal muestra ranking, energía y último regalo; `dance.html` muestra hasta **3 bailarines** con su foto de TikTok y su nombre, debajo del cartel de donación.
- En la pista, un comentario dura 2 minutos; un donante, 5. El tier cambia el color del borde y del punto. `?avatars=0` usa solo iniciales.

## Avatares de Roblox

- El viewer escribe `!rbx su_usuario` en el chat. El bridge resuelve el ID público con `users.roblox.com`, pide su avatar full-body a `thumbnails.roblox.com` y lo guarda 1 hora.
- La imagen se sirve por `/rbx?u=...` para evitar CORS y CDN en OBS; si falla, se usa el avatar de TikTok o la inicial.
- Hay caché negativa de 5 minutos, cola de 1 petición cada 0,6 s y cooldown de 15 s por usuario.
- Se muestra el nick de TikTok, no el usuario de Roblox. Es solo una capa opcional: no se ejecuta Roblox ni Roblox Studio, y no hay afiliación con Roblox.
- Los avatares son contenido de terceros: modera nombres y no los guardes más allá de la caché.

## Ledger

`data/state.json` guarda usuarios, secuencias, grants recientes y claves vistas. Está en `.gitignore`. Bórralo o usa “Reiniciar ledger” para empezar de cero. Si el bridge se cae, al volver a arrancar continúa con el mismo `lastSeq`: el cliente pide solo lo que se perdió.

`live-client.js` recuerda `lastSeq` en `localStorage`, así que recargar el juego no vuelve a aplicar regalos ya usados. Usa `storageKey: null` si quieres desactivarlo.

## Seguridad

- El bridge escucha **solo en 127.0.0.1**. No lo abras a internet.
- Solo acepta peticiones y WebSockets del mismo origen; una web abierta en el mismo equipo no puede inyectar regalos ni reiniciar el ledger.
- `ADMIN_TOKEN` es opcional y protege `/ingest` y `/reset`:

```powershell
$env:ADMIN_TOKEN = "una-clave-larga"
npm.cmd start
```

Abre el panel una vez como `http://127.0.0.1:8787/admin?token=una-clave-larga`; el panel recuerda el token en `sessionStorage`.

Variables de entorno: `PORT`, `HOST`, `DATA_DIR` (por defecto `live/data`), `ADMIN_TOKEN` y `TIKTOK_USERNAME`.

## Cumplimiento

- No hay azar pagado: cada regalo tiene un efecto determinista.
- No se prometen premios reales ni victorias.
- El overlay filtra los textos con `escape`; para producción añade lista negra de nicks/avatares y un moderador.
- Mantén la ingesta en local/residencial; no la subas a un VPS de datacenter.
- Revisa las políticas de TikTok LIVE sobre regalos por acciones antes de activar la economía real.

## Siguiente fase

El plan detallado, con los campos exactos del juego y los topes de balance, está en [`INTEGRACION.md`](INTEGRACION.md). Resumen:

1. Añadir un hook `battlemon:battle` al empezar la batalla (sin lógica nueva).
2. `live/game-live.js` pone nombre de donante y aplica `grant.tier.effect` sobre `maxHp`, `atk`, `def`, `effects.atkup` y `effects.defup`.
3. Revivir T4 solo tras probarlo; si descuadra, sustituirlo por escudo + área.
4. Ranking, corona y eventos de likes/comentarios.
5. Pruebas de caos: duplicados, recarga del juego, caída del bridge y 30 minutos a 4×.

Hasta entonces, el juego sigue funcionando como siempre; este MVP demuestra la conexión, la economía de eventos y el overlay.
