# Battle Mon

Simulador de combate en tiempo real entre dos equipos de criaturas controladas por IA. Un solo archivo, sin dependencias externas.

Repositorio: https://github.com/DanielCB096/Game

Este repositorio reúne tres juegos independientes, todos de un solo archivo:

- **Battle Mon** — este `index.html`, en la raíz.
- [**UMBRAL**](Umbral/) — sigilo táctico con mapas procedurales.
- [**CONTRAPESO**](Contrapeso/) — puzzle determinista de equilibrio.

## Jugar online

- [Battle Mon](https://danielcb096.github.io/Game/)
- [UMBRAL](https://danielcb096.github.io/Game/Umbral/)
- [CONTRAPESO](https://danielcb096.github.io/Game/Contrapeso/)

## Abrir

Abre `index.html` en un navegador moderno (Chrome, Edge, Firefox). No hace falta servidor.

Si quieres que el navegador conserve los equipos y el tema de forma fiable, sírvelo por HTTP:

```powershell
cd C:\proyectos\Game
python -m http.server 8765
```

Y entra en `http://127.0.0.1:8765/index.html`.

> El juego usa `localStorage`. Algunos navegadores aíslan el almacenamiento de los archivos `file://` entre recargas; en ese caso el guardado no persiste hasta servirlo por HTTP. No afecta al combate.

## Cómo se juega

1. Elige arena.
2. Elige un **contrato de combate** (opcional) o pulsa **Reto del día** para cargar el desafío de la fecha.
3. Arma el Equipo A y el Equipo B con 1–6 criaturas: especie, personalidad, **reliquia** y nombre.
4. Pulsa **Iniciar combate**.
5. Observa: no controlas a nadie durante la pelea.

Las **sinergias de equipo** se activan solas: 2 criaturas del mismo tipo o rol, o 3 tipos distintos para Armonía. La tarjeta de cada equipo muestra las que tiene activas.

En el selector de modo también están **Torneo** (3 rondas) y **Expedición** (7 nodos con combates, descanso, tienda, evento y recompensas).

### Controles

- `Espacio`: pausa / continuar.
- `1`, `2`, `3`, `4`: velocidad 0.5×, 1×, 2×, 4×.
- `R`: repetir combate.
- `Esc`: volver a configuración.
- Botones de la cabecera: pausa, velocidad, repetir, equipos y tema claro/oscuro/automático.

## Qué hay dentro

- 12 criaturas originales: Brasal, Magmón, Aqualis, Salpico, Verdín, Tronzano, Lumín, Chispín, Voltán, Pira, Nimbo y Zarza.
- Tipos Fuego, Agua, Planta y Eléctrico con ventaja ×2 / desventaja ×0.5.
- Suelos tipados, lava, charcos, rocas y muros; arena Tormenta con suelo eléctrico.
- Eventos vivos: lluvia de meteoros, tormenta eléctrica y lluvia vital.
- **Contratos de combate:** 6 reglas globales (furia temprana, sequía, estados persistentes, viento solar, sobrecarga y clima vivo) más el combate limpio, con banner, chip de HUD y registro.
- **Reto del día:** misma semilla, contrato y equipos deterministas para todos los que abran el juego esa fecha.
- **Reliquias:** 11 objetos por criatura: pasivas de stats y disparadores al recibir golpe, curar aliados o recoger objetos, visibles en configuración, canvas y panel de combate.
- **Sinergias de equipo automáticas:** 2+ del mismo tipo o rol activan bonus (Combustión, Marea, Raíces, Circuito, Muralla, Vanguardia, Coro); 3 tipos distintos activan Armonía. Se muestran en configuración, panel y registro.
- Semilla manual, enlaces de repetición compartibles y combates deterministas; la repetición guarda también el contrato.
- 4 movimientos por criatura, efectos de estado, curación, buffs y empuje.
- Golpe letal del 1% por impacto, anunciado en pantalla y registro.
- IA de utilidad con seis estados: pelear, huir, recuperar, pedir ayuda, reposicionar y recoger.
- Personalidades Valiente, Cobarde, Astuto y Leal.
- Cooperación: foco de equipo, llamadas de ayuda, tanques que se interponen y absorben daño, aliados que se cubren detrás de ellos.
- Sanador Lumín: cura, potencia ataque, protege y ataca cuando puede.
- Objetos periódicos: esencia de poder, guardia, néctar vital, energía y cristal de evolución.
- Evolución de criatura por 2 bajas o 2 cristales: sprite evolucionado único por especie, estadísticas, aura y cinemática que pausa el combate.
- Animaciones de ataque: olas, rayos, meteoros, burbujas, esporas, espinas y haces de curación.
- Curas y buffs de área, además de golpes con alcance múltiple para los movimientos que lo permiten.
- **Modo torneo de 3 rondas:** equipo y vida persistentes, rivales automáticos, recompensas entre rondas, reintento y pantalla de campeón.
- **Expedición roguelite de 7 nodos:** escuadrón de hasta 3 criaturas, combates con arena/contrato propios, descanso, evento, tienda con chispas y recompensas; vida, reliquias y evoluciones persisten.
- **Guardado de expedición:** la run se conserva en `localStorage` y al recargar aparece “Continuar la run” desde el nodo y la fase guardados.
- **Laboratorio de balance:** 20/50/100 simulaciones, winrate, duración, letales, evoluciones y rendimiento por criatura.
- Registro, pausa, velocidad, resultado con MVP, guardado local y temas.
- Responsive para escritorio, tablet y móvil.

## Documentación

- [`DISENO.md`](DISENO.md): decisiones, fórmulas, estado de implementación, pruebas y pendientes.
- [`PROMPT.md`](PROMPT.md): encargo original y resumen de decisiones.
