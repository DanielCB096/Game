# UMBRAL — documento de diseño y estado

## 1. Ficha

- **Género:** infiltración táctica por turnos.
- **Formato:** un solo `index.html`, canvas 2D, HTML/CSS/JS, sin dependencias ni assets externos.
- **Idioma:** español.
- **Sesión objetivo:** 5–12 minutos.
- **Estado:** fase 2 inicial: vertical slice + 3 contratos, perfil, créditos, mejoras, tutorial y guardias variados.
- **Relación con Battle Mon:** proyecto separado. Solo comparte ideas generales (semilla, simulación determinista, UI en un archivo); no reutiliza código del juego anterior.

## 2. Decisión de producto

Battle Mon demuestra un simulador donde el jugador configura y observa. UMBRAL demuestra lo contrario: **control directo, decisiones espaciales y consecuencias inmediatas**.

La prioridad no es añadir contenido, sino comprobar que el bucle de infiltración funciona:

> entrar → observar patrones → planificar → moverse → reaccionar → extraer.

## 3. Bucle de juego

1. La semilla genera una instalación.
2. El jugador ve el mapa, el terminal y la salida.
3. Observa guardias, conos de visión y cámara.
4. Se mueve una celda o espera; cada acción consume un turno.
5. Los guardias se actualizan, la cámara gira y se calcula la detección.
6. Si la detección llega a 100 o un guardia pisa al jugador, termina la run.
7. Si copia los datos y llega a la salida, gana.

## 4. Generación del mapa

- Rejilla fija de **23 × 15** celdas.
- División BSP recursiva del área interior (profundidad 3).
- Cada hoja genera una habitación rectangular de 3–7 × 3–5.
- Las habitaciones se conectan con pasillos en L, ordenadas por posición.
- Si el BSP produce menos de 4 habitaciones, se usa un mapa de respaldo de 6 habitaciones.
- La habitación inicial, la del objetivo y la de extracción son distintas.
- El objetivo es la habitación más lejana desde el inicio por BFS.
- La extracción es la habitación más lejana desde el objetivo.
- Los guardias se colocan en habitaciones libres; si faltan, se usan puestos de pasillo alejados del inicio. Cantidad y tipos dependen del contrato.
- Las cámaras se reparten en habitaciones distintas, empezando por la del objetivo y la extracción; nunca comparten celda con un guardia.
- La semilla controla el mapa y las posiciones; no hay aleatoriedad durante el combate.

## 5. Guardias y cámara

### Guardias

La cantidad depende del contrato: **2 o 3**. Hay tres tipos:

| Tipo | Visión | Detección | Movimiento | Rasgo |
|---|---|---:|---|---|
| Patrulla | 5,2 celdas, ±0,54 rad | 19 | 1 celda/turno | Patrulla entre dos puntos |
| Centinela | 5,0 celdas, ±0,62 rad | 17 | 0 | Estático; escanea y gira hacia ruidos |
| Perro | 3,6 celdas, ±0,50 rad | 16 | 2 celdas/turno | Oye ruido a +2 celdas; persigue rápido |

- La línea de visión usa Bresenham sobre la rejilla; las paredes bloquean.
- Estados:
  - `patrol`: va a un waypoint y vuelve.
  - `investigate`: va al último ruido o posición vista.
  - `chase`: persigue al jugador durante un máximo de 3 turnos sin verlo.
- El centinela no abandona su puesto: escanea con una oscilación sinusoidal, gira hacia el ruido o el jugador y vuelve a escanear.
- Movimiento por BFS, una celda por turno (dos para el perro).
- Si un guardia pisa la celda del jugador, termina la run.
- Los guardias son deterministas: mismos estímulos y misma semilla → mismo resultado.

### Cámaras

- Una o dos cámaras según el contrato.
- Se reparten en habitaciones distintas, empezando por la del objetivo y la extracción.
- Rango **6,2 celdas**, semiángulo **0,62 rad**.
- Giran de forma sinusoidal según el turno.
- El EMP las apaga durante **3 turnos**.
- Pueden detectar al jugador sin que los guardias lo vean.

## 6. Detección

Cada turno:

1. Se actualizan las cámaras.
2. Se propaga el ruido de la acción del jugador.
3. Se mueven los guardias.
4. Se calcula si alguna cámara o guardia ve al jugador.
5. Si lo ven:
   - patrulla: **+19**; centinela: **+17**; perro: **+16**.
   - cámara: **+10**.
6. La ganancia se multiplica por el modificador del contrato: **×1,0 / ×1,15 / ×1,3**.
7. Si nadie lo ve: **−8** de detección.
8. A 100 de detección: derrota.

Los guardias solo persiguen cuando ven al jugador; el centinela gira pero no abandona su puesto. La cámara puede subir la detección sin iniciar persecución directa; esto mantiene la tensión sin convertirla en una alarma automática.

### 6.1 Contratos, créditos y desbloqueo

| Contrato | Guardias | Cámaras | Detección | Recompensa base |
|---|---|---:|---:|---:|
| Oficina administrativa | 1 patrulla + 1 centinela | 1 | ×1,0 | 12 |
| Centro de datos | 1 patrulla + 1 perro + 1 centinela | 1 | ×1,15 | 22 |
| Torre de seguridad | 1 centinela + 1 perro + 1 patrulla | 2 | ×1,3 | 36 |

- El contrato siguiente se desbloquea al completar el anterior.
- Créditos al ganar: `recompensa base + bonus de velocidad (18 − turno/4) + bonus de sigilo (12 − veces visto × 3)`.
- Repetir un contrato ya completado da el 25% de la recompensa.
- Perfil en `umbral.profile.v1`: créditos, contratos completados, mejor número de turnos por contrato, tutorial completado y mejoras.
- Mejoras permanentes:
  - **+1 distractor**: 20 créditos (segundo nivel: 34).
  - **+1 EMP**: 28 créditos (segundo nivel: 44).
- Se aplican al empezar la siguiente partida.

### 6.2 Tutorial interactivo

- Contrato especial: 1 patrulla, 0 cámaras, herramientas 1/1 y detección ×0,8.
- Pasos en pantalla:
  1. Moverse.
  2. Agacharse.
  3. Lanzar un distractor.
  4. Copiar los datos y escapar.
  5. Llegar a la salida.
- Se puede empezar desde el botón **Tutorial** del menú.
- Al completarlo se guarda `tutorialDone` y el resultado ofrece empezar el primer contrato.

## 7. Ruido y herramientas

| Acción | Ruido | Uso |
|---|---:|---|
| Caminar | 3 celdas | Movimiento normal |
| Agacharse | 1 celda | Pasar cerca de un guardia |
| Esperar | 0 | Dejar pasar una patrulla |
| Distractor | 7 celdas | Atraer guardias a una posición |
| EMP | 0 | Apagar cámaras 3 turnos |

- **Distractor:** 2 cargas. Se selecciona con Q y se hace clic en una celda a 6 celdas o menos.
- **EMP:** 1 carga. Apaga todas las cámaras.
- El ruido hace que los guardias entren en `investigate`; no atraviesa paredes para la vista, pero el sonido sí las atraviesa.
- El modo agachado es un toggle y no consume turno.

## 8. Objetivo y extracción

- El terminal `DATOS` está en el centro de la habitación objetivo.
- El jugador debe estar sobre el terminal y pulsar F.
- Al copiar los datos, el terminal queda marcado como `OK`.
- La salida `SALIDA` está en otra habitación.
- Si llega a la salida sin datos, el juego avisa y no termina.
- Si llega con datos y pulsa F, gana.

## 9. Interfaz

- Menú con semilla, dado, briefing, **tarjetas de contrato**, créditos, mejoras y botón de tutorial.
- HUD superior: turno, semilla, postura y estado de 1–2 cámaras.
- Panel de objetivo con barra de datos.
- Panel de detección con barra y estado (`Oculto`, `Sospecha`, `Alerta`, `Crítico`).
- Panel de herramientas con cargas.
- Registro de los últimos 10 eventos.
- Tip de tutorial superpuesto al canvas.
- Controles táctiles en móvil: cruceta, esperar, agacharse, interactuar, distractor y EMP.
- Resultado con turnos, veces visto, semilla, créditos, botón de siguiente contrato y reintento.

### 9.1 Arte de personajes

Todo se dibuja con formas de canvas; no hay sprites ni imágenes externas.

- **Infiltrador:** capa/torso con reborde cian, capucha, visor luminoso, mochila, piernas animadas y luz de pecho. Al agacharse reduce la postura y muestra un anillo verde. Al robar los datos aparece un chip ámbar.
- **Guardias humanos:** patrulla con gorra/acento naranja y centinela con placa/acento dorado; ambos tienen chaleco, hombreras, linterna y visor. El visor cambia a rojo al perseguir y a ámbar al investigar.
- **Perro:** cuerpo pequeño, cuatro patas, orejas, cola y ojos rojos; no lleva linterna.
- **Cámaras:** cuerpo con soporte, lente, LED parpadeante y orientación; en gris cuando el EMP las apaga.
- **Terminal:** consola con pantalla, líneas de datos y teclado; pasa de ámbar a verde al copiar los datos.
- **Extracción:** plataforma con chevrones y pulso verde cuando los datos están asegurados.
- Las figuras se rotan según su dirección, tienen sombra y un pequeño balanceo idle. El tamaño se adapta a la celda.

### 9.2 Música procedural

- WebAudio, sin archivos ni librerías.
- Progresión de cuatro acordes: **Dm → Bb → Gm → A**.
- Capas: drone/pad, bajo, arpegios espaciados, delay y compresor.
- La música se inicia con el primer gesto del usuario (`Comenzar`, botón ♪ o tecla M).
- Botón ♪ en el menú y en el HUD; preferencia guardada en `umbral.music`.
- Programador con lookahead para evitar cortes; la música no influye en la simulación.
- Si se apaga, baja el volumen y se detiene el planificador; al reactivarla vuelve a empezar el ciclo.

## 10. Arquitectura de un solo archivo

Bloques internos:

- `CONFIG`: constantes de visión, detección, ruido y herramientas.
- `RNG`: `mulberry32` y utilidades de semilla.
- `WORLD`: BSP, habitaciones, pasillos, BFS y línea de visión.
- `SIMULATION`: turnos, movimiento, ruido, detección, victoria/derrota.
- `AI`: patrulla, centinela, perro, investigación y persecución.
- `RENDERER`: canvas, conos, entidades, efectos y niebla de detección.
- `UI`: menú, contratos, mejoras, HUD, registro y resultado.
- `PROFILE`: créditos, contratos completados, mejores turnos, tutorial y upgrades.
- `AUDIO`: música procedural, planificador y preferencia de sonido.
- `INPUT`: teclado, ratón y botones táctiles.
- `TESTS`: API `window.UMBRAL` para validar mapas y reglas.

Estado:

- `app`: pantalla, partida activa, vista, perfil, contrato seleccionado y última semilla.
- `game`: semilla, contrato, multiplicador de detección, mapa, jugador, turno, detección, herramientas, tutorial y estado de fin.
- `map`: rejilla, habitaciones, inicio, objetivo, salida, guardias y cámaras.
- `profile`: `{ credits, completed, best, tutorialDone, upgrades }` en `umbral.profile.v1`.

Regla: **el tiempo de animación no influye en la simulación**. `performance.now()` solo se usa para partículas y efectos visuales.

## 11. Pruebas realizadas

- **Mapas por contrato:** 150 semillas × 3 contratos + tutorial: cantidad correcta de guardias y cámaras, conectividad BFS, inicio/objetivo/salida en suelo y **0 solapamientos**.
- **Cámaras:** en los 200 mapas de la torre, las 2 cámaras quedaron en habitaciones distintas y en celdas distintas.
- **Guardias variados:** el centinela permanece en su puesto y escanea; el perro se desplaza dos celdas por turno y oye más lejos.
- **Contratos:** completar Oficina da créditos y desbloquea Centro; completar Centro desbloquea Torre. La cadena se conserva en el perfil.
- **Créditos y mejoras:** una victoria de prueba dio 42 créditos; comprar +1 distractor costó 20 y la siguiente partida empezó con 3 cargas.
- **Tutorial:** los pasos de mover, agacharse, distractor, datos y salida avanzan; al terminar `tutorialDone` queda guardado y el resultado ofrece el primer contrato.
- **Determinismo:** misma semilla y mismas acciones → mismo estado de jugador, guardias, cámaras y detección.
- **Visión:** entrar en el cono de un guardia sube la detección en el primer turno (19 con patrulla).
- **Victoria:** copiar datos y llegar a la salida activa la pantalla de resultado y los créditos.
- **Reintento:** reconstruye la misma semilla/contrato con turno 0 y sin overlay.
- **Móvil:** viewport 390 × 844; cruceta, barra superior y contratos se apilan correctamente.
- **Arte:** capturas con infiltrador, patrulla, centinela, perro, 1–2 cámaras, terminal y salida.
- **Música:** AudioContext en `running`, planificador avanzando, botón ♪ / tecla M y preferencia persistente.
- **Consola:** sin errores en menú, contratos, tutorial, compras, victoria, derrota, reinicio y cambio de viewport.

Resultados de referencia:

- Semilla 837212: 6 habitaciones, inicio (4,4), objetivo (18,4), salida (4,10).
- Semilla 555 (Centro de datos): patrulla + perro + centinela; el centinela no se movió en 6 turnos y el perro avanzó.
- 200 semillas de la torre sin cámaras duplicadas ni mapas inválidos.

## 12. Pendientes

1. **Fase 2 inicial completada:** contratos, perfil, créditos, mejoras, tutorial y guardias variados.
2. Siguientes mecánicas: cámara móvil, alarmas con refuerzos y guardias de élite.
3. Replays y semillas compartibles.
4. Más variedad de habitaciones y objetivos secundarios.
5. Laboratorio de balance de detección/ruido y dificultad.
6. Mapas de mayor tamaño solo si no perjudican la legibilidad móvil.
7. Tienda de mejoras más profunda (herramientas pasivas, equipamiento).
8. Validación humana: comprobar que una persona entiende el bucle en menos de un minuto y quiere repetir.

## 13. Qué no construir en esta fase

- Combate armado.
- Multijugador, backend o cuentas.
- Árbol tecnológico grande.
- Historia cinematográfica.
- Mapas enormes.
- Editor de niveles.
- Docenas de enemigos.
- Inventario complejo o crafting.
- Microtransacciones.
- Dificultad adaptativa antes de validar el bucle.
