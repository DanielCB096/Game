# Club Roblox · prototipo local

Mapa 3D con avatares de Roblox bailando y el nombre de TikTok encima. El bridge alimenta una cola; Roblox Studio la consulta cada segundo.

## 1. Arranca el bridge

```powershell
cd live
npm.cmd start
```

Comprueba <http://127.0.0.1:8787/health> y que el LIVE esté conectado.

## 2. Abre Roblox Studio

1. Nuevo proyecto **Baseplate**.
2. `Vista → Explorador`.
3. En `ServerScriptService`, añade un **Script** y pega `ClubServer.lua`.
4. En `StarterPlayer → StarterPlayerScripts`, añade un **LocalScript** y pega `CameraClient.lua`.
5. `Inicio → Configuración del juego → Seguridad → Permitir solicitudes HTTP`.
6. Pulsa **Play** (F5).

En la ventana de salida debe aparecer:

```
[BattleMon] Club construido. Bridge: http://127.0.0.1:8787
```

Si aparece “No conecta con el bridge”, revisa HTTP y que el bridge siga abierto.

## 3. Prueba

- Abre <http://127.0.0.1:8787/admin> y envía un comentario.
- El comentario debe aparecer como un bailarín con su nombre.
- Escribe `!rbx usuario_de_roblox` desde el panel: el bailarín cambia a ese avatar real.
- Los regalos cambian el color del nombre según T1–T5.

## 4. OBS

1. Añade una fuente **Captura de ventana** apuntando a la ventana de Roblox Studio en Play.
2. Recorta la barra superior de Studio y deja solo el viewport.
3. Colócala a 1080×608 centrada (o 1080×720) y oculta la fuente `BM · Juego`.
4. Mantén `BM · Overlay` y `BM · Baile` encima.

Para una emisión vertical limpia, cambia el tamaño de la ventana de Studio a 16:9 antes de Play y captura solo el viewport.

## Límites

- Es un prototipo **local**: Roblox Studio no puede llamar a `127.0.0.1` desde un servidor publicado. Para producción hay que publicar una experiencia y usar un relay HTTPS.
- Studio + Roblox + OBS + bridge consumen RAM/GPU; cierra Chrome durante el LIVE.
- Los avatares de Roblox son contenido de terceros: modera nombres y no uses logos ni assets de Roblox.
- Si el HTTP local sigue fallando, la alternativa es un túnel HTTPS (Cloudflare Tunnel) y cambiar `BRIDGE` en `ClubServer.lua`.
