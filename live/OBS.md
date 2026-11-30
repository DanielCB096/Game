# LIVE vertical de Roblox (TikTok) — operación

Escena 9:16 con multitud de avatares, nombres encima, host real y bailes
procedurales, alimentada por los comentarios/regalos del LIVE de TikTok.

Todo es local: bridge Node en `127.0.0.1:8787`, Roblox Studio en el mismo
equipo y OBS capturando la ventana de Studio.

## 1. Arranque

```powershell
cd live
npm install          # solo la primera vez
node bridge.js       # http://127.0.0.1:8787
```

El bridge abre el WebSocket de Euler con `TIKTOK_USERNAME` y
`TIKTOK_SIGN_API_KEY` de `.env`. Si el canal no está en vivo, se queda en
`retrying` y reintenta cada 60 s; no es un error.

## 2. Roblox Studio

1. Abre `Place1` (o el lugar guardado) en Studio.
2. Detén cualquier Play anterior: **Shift+F5**.
3. Ejecuta el instalador en la **Command Bar**:

   ```powershell
   powershell -ExecutionPolicy Bypass -File live\_runbar.ps1 -File live\_install.lua
   ```

   El script escribe `_install.lua` en la Command Bar por UI Automation y
   pulsa **Ejecutar**. Si prefieres hacerlo a mano: copia el contenido de
   `_install.lua` en la Command Bar y pulsa Enter.
4. Pulsa **F5** (o `_studio.ps1 -Keys F5`).

`_install.lua` hace, en este orden:

- Se niega a ejecutarse si Studio está en Play.
- Activa `HttpService.HttpEnabled`.
- Borra Baseplate, `SpawnLocation` y escenas viejas.
- Instala `TikTokLiveStageServer` (ServerScriptService) y
  `TikTokStageClient` + `DanceEngineClient` (StarterPlayerScripts) leyendo
  los `.lua` del bridge.
- Reporta `install ok` a `/studio/report`.

### Automatización (solo Windows)

| Script | Para qué |
|---|---|
| `_runbar.ps1 -File _install.lua` | Pega y ejecuta en la Command Bar |
| `_studio.ps1 -Keys F5` / `-Keys ShiftF5` | Probar / Detener |
| `_vertical.cjs` | Ajusta OBS y captura `vertical-test.png` |
| `_video.cjs` | Graba `prueba-live.mp4` con eventos de prueba |
| `_prueba.cjs` | Comentario + `!rbx` + regalo, con capturas |

## 3. OBS

Escena `Battle Mon LIVE`, lienzo **1080×1920**, 30 fps.

| Fuente | Tipo | Ajustes |
|---|---|---|
| `BM · Fondo` | Color | `#0b1119`, visible |
| `BM · Roblox` | Captura de ventana | `RobloxStudioBeta.exe`, método **WGC**, cursor apagado |
| `BM · Juego`, `BM · Overlay`, `BM · Baile` | Navegador | **desactivadas** (son del Battle Mon anterior) |

Recorte de `BM · Roblox` (medido con la ventana de Studio maximizada,
1920×1009 y el viewport del cliente):

- Izquierda **956**, Superior **134**, Derecha **592**, Inferior **219**
- Escala **1080 / 372 ≈ 2.903**

Eso deja un recorte de 372×656 (9:16 exacto) que se escala a 1080×1920.
`_vertical.cjs` aplica estos valores por obs-websocket; si cambias el
tamaño de la ventana de Studio o su distribución de paneles, vuelve a
medir con `node _raw.cjs "BM · Roblox" raw.png`.

La cámara del juego es fija (`CameraAnchor`): `(0, 13, -16.5)` mirando a
`(0, 1.8, 14)`, FOV 64. El recorte 9:16 define el encuadre final.

### Grabar

OBS debe tener una carpeta de grabación válida. `_video.cjs` la fija en
`live/recordings` antes de grabar (la carpeta `Vídeos` del perfil puede
estar bloqueada o redirigida y OBS falla con *Unable to open file*).

## 4. Qué pasa cuando llega un evento

| Evento | Efecto en la escena |
|---|---|
| Comentario | Ocupa el primer puesto libre y muestra el nombre |
| `!rbx usuario` | Resuelve el UserId y carga su avatar real en ese puesto |
| Regalo | Entra como bailarín y suma monedas al ledger (`T1`–`T5`) |
| Like | Suma energía |

Los 24 puestos se llenan de adelante hacia atrás (3 columnas × 8 filas) y
se reciclan por TTL de 10 minutos. Los nombres se muestran solo en las
tres primeras filas para no tapar la escena.

Bailes procedurales propios, sin copiar emotes: `67`, `bounce`, `wave` y
`hype`, rotando cada 15 s a 124 BPM. El motor aliasa los huesos de R6
(`Left Shoulder`, `Right Hip`, `RootJoint`) para que también bailen los
avatares R6.

## 5. Host

`HOST_USER_ID` en `TikTokLiveStageServer.lua` apunta al usuario real
(ahora `9205136275`, DanielCB096). Se coloca sobre una tarima con borde
neón detrás de la multitud. Si el avatar falla, no se construye el host y
la escena sigue funcionando.

## 6. Diagnóstico

- `GET /health` — estado del bridge y del LIVE.
- `GET /studio/report` — último reporte y errores de Studio.
- `GET /stats` — ledger, usuarios y energía.
- Si un avatar no carga, el servidor manda `kind: "avatar"` con el error
  exacto de `CreateHumanoidModelFromUserId` y del fallback.

## 7. Límites conocidos

- Un servidor publicado no puede llamar a `127.0.0.1`: esto funciona con
  Studio local y OBS en el mismo equipo.
- El LIVE debe estar activo para que entren eventos reales.
- Los avatares que no escriben `!rbx` usan un avatar genérico; es
  intencional para no pedir datos de más.
- Contenido +18 con moderación; sin apuestas, premios reales ni victoria
  garantizada.
