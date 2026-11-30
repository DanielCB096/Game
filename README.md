# Battle Mon

Simulador de combate en tiempo real entre dos equipos de criaturas controladas por IA. Un solo archivo, sin dependencias externas.

Repositorio: https://github.com/DanielCB096/Game

## Abrir

Abre `index.html` en un navegador moderno (Chrome, Edge, Firefox). No hace falta servidor.

Si quieres que el navegador conserve los equipos y el tema de forma fiable, sírvelo por HTTP:

```powershell
cd C:\proyectos\proyectos\Game
python -m http.server 8765
```

Y entra en `http://127.0.0.1:8765/index.html`.

> El juego usa `localStorage`. Algunos navegadores aíslan el almacenamiento de los archivos `file://` entre recargas; en ese caso el guardado no persiste hasta servirlo por HTTP. No afecta al combate.

## Cómo se juega

1. Elige arena.
2. Arma el Equipo A y el Equipo B con 1–6 criaturas: especie, personalidad y nombre.
3. Pulsa **Iniciar combate**.
4. Observa: no controlas a nadie durante la pelea.

### Controles

- `Espacio`: pausa / continuar.
- `1`, `2`, `3`, `4`: velocidad 0.5×, 1×, 2×, 4×.
- `R`: repetir combate.
- `Esc`: volver a configuración.
- Botones de la cabecera: pausa, velocidad, repetir, equipos, sonido y tema claro/oscuro/automático.

## Sonido

Todo el audio se sintetiza con WebAudio: no hay archivos ni dependencias. El navegador exige un primer clic para activarlo. El botón `🔊/🔇` silencia efectos y música, y la preferencia se guarda en `localStorage`.

La batalla tiene **música original por capas** a 132 BPM en Re menor (loop de 8 compases): bajo, arpegio, pad, melodía, percusión y una capa de tensión. La intensidad cambia con el combate:

- **Intro:** arranque con pad, bajo y melodía espaciada.
- **Normal:** entran arpegio, melodía completa y percusión.
- **Peligro:** cuando alguna criatura baja del 30 % de vida o empieza la furia (72 s).
- **Colapso:** a los 125 s, con bajo en corcheas, alarmas de tritono y melodía retirada.
- **Victoria:** fanfarria en Re mayor al mostrarse el resultado.

Las transiciones se cuantizan al compás; el golpe letal y la cinemática de evolución bajan la música (ducking), y la evolución termina con un chime ascendente. La música va unos 12–14 dB por debajo de los efectos y usa compresor y limitador propios. El volumen se puede ajustar desde la consola con `BattleMon.musicSetVolume(0.6)`; se guarda en `battlemon.musicvol`.

## Qué hay dentro

- 7 criaturas originales: Brasal, Magmón, Aqualis, Salpico, Verdín, Tronzano y Lumín.
- Tipos Fuego, Agua y Planta con ventaja ×2 / desventaja ×0.5.
- Suelos tipados, lava, charcos, rocas y muros.
- 4 movimientos base por criatura; algunas tienen un 5.º de movilidad (salto, carga, marea o tirón).
- Remate letal: 1,5% por golpe si el objetivo está al ≤20% de vida, con un máximo por equipo, anunciado en pantalla y registro.
- IA de utilidad con seis estados: pelear, huir, recuperar, pedir ayuda, reposicionar y recoger.
- Personalidades Valiente, Cobarde, Astuto y Leal.
- Cooperación: foco de equipo, llamadas de ayuda, tanques que se interponen y absorben daño, aliados que se cubren detrás de ellos.
- Sanador Lumín: cura, potencia ataque, protege y ataca cuando puede.
- Objetos periódicos: esencia de poder, guardia, néctar vital, energía y cristal de evolución.
- Evolución de criatura por 2 bajas o 2 cristales: nueva forma, estadísticas, aura, corona y cinemática que pausa el combate.
- Registro, pausa, velocidad, resultado con MVP, guardado local y temas.
- Sonido sintetizado (impactos, curación, evolución, letal, objetos, interfaz) con silencio persistente.
- Música de batalla procedural por capas, con estados de intensidad, ducking y fanfarria final.
- Sprites de pixel art 96×96 para las 7 criaturas, con 8 frames de idle, parpadeo y contorno selectivo.
- Responsive para escritorio, tablet y móvil.

## LIVE en TikTok

`live/` contiene un bridge local (Node) que recibe regalos, comentarios y likes, los deduplica y los convierte en ventajas deterministas para los espectadores. Incluye overlay para OBS, panel de operador y simulador; el juego sigue intacto y funciona sin el bridge.

```powershell
cd live
npm.cmd install
npm.cmd start
# panel:   http://127.0.0.1:8787/admin
# overlay: http://127.0.0.1:8787/overlay
```

Más detalles y el plan de integración: [`live/README.md`](live/README.md), [`live/OBS.md`](live/OBS.md) y [`live/INTEGRACION.md`](live/INTEGRACION.md).

## Documentación

- [`DISENO.md`](DISENO.md): decisiones, fórmulas, estado de implementación, pruebas y pendientes.
- [`PROMPT.md`](PROMPT.md): encargo original y resumen de decisiones.
