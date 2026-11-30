# Battle Mon — Documento de diseño y estado

> Documento vivo. Todo lo que se decide, se implementa o se propone debe quedar aquí para no perderlo.
> Última actualización: 2026-11-27

---

## 1. Ficha del proyecto

- **Nombre:** Battle Mon.
- **Formato:** un solo archivo `index.html` con HTML, CSS y JavaScript; canvas 2D; sin dependencias externas.
- **Género:** simulador de combate entre dos equipos de criaturas controladas por IA.
- **Jugador:** no controla durante el combate. Arma equipos, elige arena y observa.
- **Idioma:** español.
- **Persistencia:** `localStorage` para equipos, arena y tema.
- **Atajos:** `Espacio` pausa, `1–4` velocidad, `R` repetir, `Esc` volver a equipos.
- **Pantallas:** configuración → combate → resultado (revancha / cambiar equipos).

### Nota sobre Pokémon

El usuario pidió inicialmente reutilizar modelos de Pokémon. No se copian sprites, modelos, nombres ni personajes reales de Pokémon: el juego usa **criaturas originales** con estética de pixel art de RPG de monstruos (homenaje, no reproducción). La decisión se mantiene aunque el uso sea privado.

---

## 2. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Estilo | Pixel art original dibujado por código, paleta de RPG de monstruos. |
| Movimiento | Continuo y libre, colisiones circulares, sin cuadrícula. |
| Arena | Fija, visible entera, escalada al contenedor; sin scroll ni cámara. |
| Observación | Registro de eventos + pausa + velocidades 0.5×/1×/2×/4× + razonamiento sobre cada criatura y panel “Equipos y mentes”. |
| Tamaño de equipo | 1 a 6 criaturas por equipo. |
| Balance de equipos | Libre, sin restricciones; se permiten especies y personalidades repetidas. |
| Duración | Hasta que un equipo se queda sin criaturas. Sin límite duro; hay furia y colapso para evitar estancamientos. |
| Guardado | Equipos, arena y tema en `localStorage`. |
| Tema | Claro / oscuro / automático con variables CSS. |
| Nombre | Battle Mon. |

---

## 3. Reglas del juego

### 3.1 Tipos

- **Fuego** vence a **Planta**.
- **Agua** vence a **Fuego**.
- **Planta** vence a **Agua** y a **Eléctrico**.
- **Eléctrico** vence a **Agua**.
- Fuego ↔ Eléctrico es neutro en ambos sentidos.
- Ventaja: daño ×2. Desventaja: ×0.5. Neutro: ×1.
- La tabla se implementa con listas de ventajas (`strong`), así que se pueden añadir más relaciones o tipos sin reescribir la lógica.

### 3.2 Criaturas

Cada criatura tiene:

- Vida, energía (100), velocidad, ataque y defensa.
- 4 movimientos con potencia, coste, alcance, enfriamiento y efecto opcional.
- Tipo, personalidad y nombre.
- Rol visible: Equilibrado, Tanque, Veloz, Apoyo o Sanador.

### 3.3 Estados

- **Quemar:** daño por segundo durante unos segundos.
- **Ralentizar:** reduce velocidad temporalmente.
- **Aturdir:** pierde unos instantes de acción.
- **Curar:** recupera vida propia o de un aliado.
- **Aumentar defensa:** reduce el daño recibido.
- **Potenciar ataque:** aumenta el daño infligido (nuevo, para el Sanador).
- **Empujar:** desplaza al objetivo.
- **Golpe letal:** **1% por cada golpe que hace daño**; mata al instante, sin importar la vida. No se aplica a daño por quemadura, lava ni colapso. Se anuncia con banner, flash, sacudida, partículas, texto grande y entrada de registro.

### 3.4 Suelos y peligros

- Suelo del mismo tipo que la criatura: daño ×1.3 y velocidad ×1.15.
- Suelo del tipo que vence a la criatura: daño ×0.85 y velocidad ×0.9.
- Suelos mezclados mediante ruido; arena predefinida o aleatoria.
- **Lava:** daño continuo; las criaturas de Fuego son inmunes.
- **Charco:** ralentiza; las criaturas de Agua son inmunes.
- **Rocas y muros:** bloquean movimiento, bloquean proyectiles y sirven de cobertura (línea de visión).

### 3.5 Arenas

- Volcán, Laguna, Bosque, Ruinas, Tormenta y Aleatoria.
- **Tormenta:** suelo eléctrico con parches de agua, charcos conductores, rocas y muros de contención.
- Generación con semilla; la misma semilla reproduce la misma arena y combate.
- Obstáculos y peligros se colocan evitando zonas de salida y solapamientos.

### 3.6 Movimiento y combate

- Movimiento continuo con aceleración, separación entre criaturas y resolución de colisiones.
- Proyectiles con velocidad, radio, alcance y posible área.
- Los proyectiles pueden ser **bloqueados por el cuerpo de un aliado del objetivo**: la intercepción física ya funciona porque el proyectil impacta a cualquier criatura del equipo contrario al lanzador.
- Los ataques cuerpo a cuerpo requieren línea de visión.
- Energía se regenera con el tiempo; recuperarse la acelera y da vida por segundo.
- **Furia:** a los 72 s todo el daño aumenta progresivamente.
- **Colapso:** a los 125 s toda la arena hace daño porcentual creciente, la regeneración de recuperarse se detiene y las curas se reducen al 35 % para garantizar que el combate termina.

### 3.7 Cuarto tipo: Eléctrico

- **Ventaja:** Eléctrico vence a Agua.
- **Desventaja:** Planta vence a Eléctrico.
- **Neutro:** Fuego ↔ Eléctrico; el resto de combinaciones con Eléctrico son neutras.
- **Suelo eléctrico:** daño ×1.3 y velocidad ×1.15 para criaturas eléctricas; penaliza a las de Agua (×0.85 daño, ×0.9 velocidad).
- **Arena Tormenta:** base eléctrica con parches de Agua y Neutral, 3 charcos, 3 rocas y 2 muros.

#### Chispín

- Tipo Eléctrico, rol Veloz.
- 126 PV, 124 velocidad, 21 ataque, 9 defensa.
- Movimientos:
  - **Chispazo:** ataque básico a distancia; ralentiza.
  - **Rayo:** proyectil rápido y potente; aturde.
  - **Cadena eléctrica:** descarga circular a su alrededor; aturde.
  - **Sobrecarga:** +40% ataque durante 6 s.
- Forma evolucionada: **Chispín Tormenta**.

#### Voltán

- Tipo Eléctrico, rol Tanque.
- 192 PV, 70 velocidad, 18 ataque, 19 defensa.
- Movimientos:
  - **Puño estático:** golpe cuerpo a cuerpo; aturde brevemente.
  - **Descarga:** proyectil con área y aturdimiento.
  - **Campo eléctrico:** daño y aturdimiento en área alrededor.
  - **Jaula de Faraday:** reduce el daño recibido.
- Forma evolucionada: **Voltán Galvánico**.

### 3.8 Especies adicionales: Pira, Nimbo y Zarza

Roster ampliado a **12 criaturas** y tres roles nuevos/ampliados.

#### Pira — Fuego, Artillera
- 118 PV, 88 velocidad, 23 ataque, 8 defensa.
- **Cohete:** proyectil básico de largo alcance.
- **Bola de fuego:** explosión amplia que quema.
- **Cortina de humo:** ralentiza en área.
- **Meteoro:** artillería pesada con gran área.
- Forma evolucionada: **Pira Solar**.

#### Nimbo — Agua, Sanadora
- 142 PV, 92 velocidad, 14 ataque, 12 defensa.
- **Gotita:** ataque básico que ralentiza.
- **Lluvia cura:** cura a un aliado.
- **Marea protectora:** escudo y cura pequeña.
- **Bruma:** ralentiza en área.
- Forma evolucionada: **Nimbo Monzón**.

#### Zarza — Planta, Controladora
- 170 PV, 86 velocidad, 17 ataque, 15 defensa.
- **Espina:** proyectil básico.
- **Lazo de raíces:** aturde a distancia.
- **Bosque de espinas:** daño y ralentización en área.
- **Corteza espinosa:** reduce el daño recibido.
- Forma evolucionada: **Zarza Espinada**.

### 3.9 Eventos vivos de arena

- El primer evento ocurre entre los **13 y 21 s**; después, cada 17–27 s si el combate sigue.
- Aviso de 1,2–1,3 s con banner, tinte de pantalla, chip y registro; luego se activa.
- **☄ Lluvia de meteoros:** 5,2 s de impactos en zonas aleatorias; daño, quemadura y empuje. Más probable en Volcán y Ruinas.
- **⚡ Tormenta eléctrica:** 6,6 s de rayos sobre criaturas aleatorias; daño y aturdimiento. Las criaturas Eléctricas se cargan (+ataque temporal y energía). Más probable en Tormenta.
- **✚ Lluvia vital:** 6,2 s curando a todos los combatientes y regenerando energía. Más probable en Laguna y Bosque.
- El evento se pausa con la cinemática de evolución y con la pausa manual.
- Participa en combates normales, torneo y laboratorio.
- Efectos visuales: lluvia, tintes, rayos, meteoros y anillos de impacto.
- Los eventos usan el RNG de la batalla, por lo que son reproducibles con la misma semilla.

### 3.10 Animaciones visuales de ataque

La mecánica de proyectiles ya existía; se añadió una capa de **estilos visuales** sin cambiar el daño ni las colisiones.

- **Ola:** `Ola de marea` se dibuja como un frente de agua ovalado que avanza hacia los rivales, con espuma y estela.
- **Rayo:** `Rayo` y `Descarga` se dibujan como una línea quebrada eléctrica con núcleo blanco.
- **Meteoro:** `Erupción` y `Meteoro` llevan una estela de fuego y un núcleo incandescente.
- **Bola de fuego/chispa:** orbes con estela y brillo.
- **Burbuja:** esfera translúcida con borde y reflejo.
- **Esporas:** grupo de partículas verdes que gira.
- **Espina/raíz:** proyectil alargado con punta y vetas.
- **Chorro:** chorro alargado con degradado y punta blanca.
- **Slash/látigo/golpe:** arcos de corte, látigo curvo, puñetazos con ondas y golpes de rama.
- **Áreas:** anillos sísmicos con grietas, niebla, humo, raíces y espinas, campo eléctrico y terremoto.
- **Auras propias:** fuego, roca, caparazón, corteza, jaula eléctrica, espinas, curación y sobrecarga.
- **Curas/buffs:** haz curvo luminoso entre lanzador y aliado, con un punto que recorre la trayectoria, más un símbolo de curación o de mejora en el objetivo.
- **Dash:** estela de salto.
- **Eventos:** meteoros, rayos y lluvia con capas de pantalla.

**Cobertura:** las 48 combinaciones de movimiento tienen una animación de proyectil o un efecto específico (`MOVE_VISUALS` / `MOVE_FX`). Los 12 evolucionados tienen sprite propio.

**Viabilidad:** alta. Cada proyectil lleva un campo `visual`; el render elige el dibujo y la simulación no se toca. Se pueden añadir más estilos sin reescribir la IA.

**Estado:** implementado y probado con ola, meteoro, rayo, bolas de fuego, terremoto, látigo, sobrecarga y haces de curación.

### 3.11 Curas, buffs y golpes en área

- **Bendición marina:** cura al objetivo y a los aliados a 135 px.
- **Lluvia cura:** cura al objetivo y a los aliados a 185 px (cura grupal del Sanador).
- **Marea protectora:** escudo de agua al objetivo y aliados a 150 px.
- **Barrera de polen:** protección al objetivo y aliados a 120 px.
- Las curas secundarias rinden un 75%; los aliados adicionales reciben su propio haz, texto y partículas.
- La IA valora el grupo completo alrededor de cada posible centro, no solo al objetivo individual.
- **Golpe de rama:** cleave de 68 px alrededor del objetivo.
- **Salto salpicante:** golpea y aturde a los enemigos en 62 px alrededor del impacto.
- Los proyectiles con radio (`llamarada`, `erupción`, `ola de marea`, `rayo`, `descarga`, `esporas`, `bola de fuego`, `meteoro`) ya aplican daño en área.
- Los movimientos de área propia (`terremoto`, `campo eléctrico`, `cadena eléctrica`, `bosque de espinas`, `cortina de humo`, `bruma`, `sismo de raíces`, `niebla`) afectan a todos los enemigos dentro del radio.

### 3.12 Contratos de combate (implementado)

Un **contrato** es una regla global opcional que se aplica a todo el combate y se elige antes de empezar. No sustituye a la arena ni a las personalidades: las modifica.

| Contrato | Efecto | Uso previsto |
|---|---|---|
| ⚔ Combate limpio | Sin modificadores | Partida base y comparaciones de balance |
| 🔥 Furia temprana | La furia de la arena empieza a los 18 s (en vez de 72 s) | Partidas más cortas y agresivas |
| ☀ Sequía | Todas las curas se reducen al 35% | Castiga equipos de soporte y alarga el valor del daño |
| 💫 Estados persistentes | Quemadura, lentitud, aturdimiento y buffs duran +60% | Da valor al control y a los movimientos de estado |
| 🌀 Viento solar | +25% velocidad y empujes +60% | Más reposicionamiento, saltos y control de zona |
| ⚡ Sobrecarga | +25% daño y +35% regeneración de energía | Ritmo alto y más uso de movimientos caros |
| 🌪 Clima vivo | El primer evento llega al 45% del tiempo normal y los siguientes al 55% | Arenas más activas y más azar visible |

- El botón 🎲 elige un contrato al azar; el elegido queda guardado y forma parte de la repetición. `createBattle` también acepta `mutator: "random"` para sortearlo con la semilla.
- Los modificadores se aplican en un único objeto `battle.mods` y solo en los puntos ya existentes: daño, cura, estados, velocidad, empuje, energía, furia y temporizador de eventos.
- El contrato aparece en el registro al empezar, en un banner durante 2,6 s, en un chip del HUD y en la pantalla de resultado.
- Funciona en combate único, torneo (el mismo contrato dura las 3 rondas), laboratorio (permite medir su impacto) y repeticiones (`#replay` guarda el contrato).
- **Reto del día:** carga una semilla, un contrato y dos equipos de 3 criaturas derivados de la fecha. Es idéntico para todos los que lo abran ese día y no necesita backend.

**Decisión de diseño:** en la primera ronda se dejaron fuera reliquias, talentos y objetos equipables para no multiplicar el balance de golpe. Los contratos dieron variedad visible con coste bajo; las reliquias se incorporan después, por partes, empezando solo por efectos pasivos.

### 3.13 Reliquias por criatura (implementado)

Cada criatura puede llevar **una reliquia**. Es una decisión de configuración, no una acción de combate: modifica sus estadísticas o uno de sus disparadores habituales.

| Reliquia | Efecto |
|---|---|
| 🔥 Brasa viva | +12% ataque |
| 🛡 Coraza de marea | +15% defensa |
| 🌱 Semilla ancestral | +12% vida máxima |
| 🪶 Pluma de tormenta | +12% velocidad |
| 🔋 Batería auxiliar | +10% energía máxima y +20% regeneración |
| 🧿 Amuleto sereno | Estados negativos duran 30% menos |
| 🦷 Colmillo cruel | +20% daño a rivales por debajo del 35% de vida |
| 💗 Corazón de combate | Cura un 6% de la vida máxima al derribar a un rival |
| 🩸 Espinas | Al recibir un golpe, devuelve un 15% del daño al atacante |
| 💞 Vínculo | Al curar a un aliado, recupera un 35% de la curación realizada |
| 🧭 Brújula | Al recoger un objeto: +12 energía y +3% de vida máxima |

- La reliquia se elige con un tercer desplegable en cada criatura y se guarda en `localStorage`, torneo, laboratorio y repeticiones.
- Los efectos pasivos se aplican al crear la criatura. Los que dependen del objetivo (`colmillo`) entran en el cálculo de daño y en la estimación de la IA; `amuleto` reduce solo estados negativos, no buffs aliados; `corazón` cura al atacante tras la baja.
- **Disparadores:** `espinas` reacciona al golpe recibido (si sobrevive) y puede matar al atacante; `vínculo` convierte una parte de la curación a aliados en autocuración; `brújula` añade energía y vida al recoger cualquier objeto. Todos muestran texto y partículas propios.
- La ficha de configuración muestra HP/velocidad ya modificados. En batalla, la reliquia aparece junto al nombre en la etiqueta del canvas y en el panel "Equipos y mentes".
- **Defaults:** A lleva Coraza (Tronzano) y Batería (Lumín); B lleva Brasa (Magmón), Colmillo (Chispín) y Corazón (Verdín). La asignación es asimétrica a propósito: con 3 reliquias por bando el equipo A ganaba cerca del 60%.
- Los rivales de torneo reciben reliquias desde la ronda 2 (50%) y todos en la ronda 3, para que el modo no se vuelva trivial.
- **Reliquias con cargas y más disparadores** quedan como fases posteriores; esta versión ya cubre golpe, curación y recogida de objetos.

### 3.14 Sinergias de equipo (implementado)

Las sinergias se activan **solas** según la composición. No hay selector: si cumples la condición, el equipo recibe el bonus.

| Sinergia | Condición | Efecto |
|---|---|---|
| 🔥 Combustión | 2+ criaturas de Fuego | +10% ataque |
| 💧 Marea | 2+ criaturas de Agua | +10% vida máxima |
| 🌿 Raíces | 2+ criaturas de Planta | +15% defensa |
| ⚡ Circuito | 2+ criaturas Eléctricas | +10% velocidad y +4% ataque |
| 🛡 Muralla | 2+ Tanques | +4% vida máxima |
| 💨 Vanguardia | 2+ criaturas Veloces | +8% velocidad y +4% ataque |
| 💞 Coro | 2+ Sanadores | +12% curación realizada |
| ✨ Armonía | 3 tipos distintos y ninguna otra sinergia | +3% ATK, DEF, PV y VEL |

- Las sinergias de tipo y de rol pueden **acumularse** (por ejemplo, 2 Fuego + 2 Tanques). Armonía solo aparece como premio de diversidad cuando no hay otra.
- Los bonus de estadísticas se aplican al crear la criatura. `Coro` multiplica la curación que realiza el lanzador; no cura a distancia por sí solo.
- **Visibilidad:** chips en la tarjeta de cada equipo, chips en el panel "Equipos y mentes", iconos junto a "EQUIPO A/B" en el canvas y una línea en el registro al empezar.
- **Torneo:** la sinergia del equipo se fija al inscribirlo y se mantiene las 3 rondas. El estado exportado guarda la clave de sinergia para no aplicarla dos veces; los supervivientes conservan el bonus aunque muera un compañero.
- **Laboratorio y replay:** se recalculan desde la composición, así que no hace falta guardarlas en el enlace.
- **Defaults:** A activa Raíces (Brasal/Tronzano/Lumín, 2 Plantas); B activa Armonía (tres tipos y tres roles distintos).
- **Balance:** 600 combates de los defaults con reliquias y sinergias: A 52,7% / B 47,3%. En pruebas controladas (misma composición a ambos lados, sinergia solo en un bando) las sinergias quedan entre 50% y 57,5% de ventaja, sin dominar.
- La varianza del 3v3 aleatorio por composición es alta; se sigue midiendo en el laboratorio. Las cifras de arriba son de pruebas controladas y de los defaults, no de una muestra pequeña de equipos aleatorios.

### 3.15 Expedición roguelite (implementado)

Un modo de **7 nodos** que usa hasta las 3 primeras criaturas del Equipo A. Combina combates con descanso, tienda y evento; la vida, las reliquias, las sinergias y las evoluciones persisten, y las criaturas caídas no vuelven salvo que una recompensa las reviva.

| Nodo | Tipo | Rivales | Boost | Reliquias rivales |
|---|---|---|---|---|
| 1 | Exploración | 2 | 0,75 | Ninguna |
| 2 | Descanso | — | — | — |
| 3 | Emboscada | 2 | 0,85 | Ninguna |
| 4 | Evento | — | — | — |
| 5 | Élite | 3 | 1,00 | 75%, uno evolucionado |
| 6 | Tienda | — | — | — |
| 7 | Jefe | 3 | 1,10 | 100%, uno evolucionado |

- Cada nodo de combate tiene **arena y contrato propios**. La ruta usa 4 de las 5 arenas no aleatorias sin repetir y 3 contratos distintos; el nodo 1 siempre es Combate limpio.
- La ruta se genera con un número de ruta y se muestra en un briefing antes de empezar: nodos, arenas, contratos, rivales, chispas y sinergia del escuadrón.
- Los rivales usan `makeStateForSpecies` con el boost del nodo; élite y jefe llevan una criatura evolucionada. Los combates usan el motor, las reliquias y las sinergias actuales.
- **Recompensas tras cada victoria** (elige 1 de 3): Vendas (45% y revive al 40%), Entrenamiento (+2 ATK, +2 DEF, +10 PV máx.) y Cristal (evoluciona o mejora un ataque).
- **Descanso (nodo 2):** Dormir (cura 40%), Entrenar (+1 ATK/DEF) o Rebuscar (+8 chispas); si hay un caído, Velar lo revive al 40%.
- **Evento (nodo 4):** Fuente clara (cura 30%), Forja arriesgada (60%: +3 ATK; 40%: −15% PV actual) o Círculo druídico (+8 PV máx. y cura 8).
- **Tienda (nodo 6):** gasta **chispas** en Elixir (12), Afilador (14), Pergamino (18) o Pluma fénix (14 si hay caídos). Se pueden comprar varios objetos y salir cuando quieras.
- **Chispas:** cada victoria da `8 + nodo×2 + supervivientes×2`. El descanso puede dar +8. Se muestran en briefing, tienda, siguiente nodo y resultado final.
- **Fin de run:** si todo el escuadrón cae, la expedición termina. Si superas los 7 nodos, pantalla de ruta completada con nodos, daño, supervivientes y chispas.
- **Interfaz:** botón de modo, Equipo B y barras de semilla/contrato ocultos, chip `🧭 Expedición N/7`, briefing, tarjetas de recompensa, descanso, tienda, evento, siguiente nodo y pantalla final.
- **Guardado:** la run se guarda en `battlemon.expedition.v1` en cada transición (briefing, nodo, recompensa, descanso, tienda, evento y siguiente nodo). Al recargar aparece **“Continuar la run”** con la ruta y el nodo actual. Si se cerró durante un combate, el nodo actual se juega desde el principio (no se guarda el estado interno del combate). El guardado se borra al terminar la run, abandonar, descartar o volver a configuración.
- “Nueva expedición” reutiliza el Equipo A y resetea estados.
- **Balance:** 10 runs automáticas con el equipo por defecto, comprando hasta 2 objetos y eligiendo recompensas según la vida: **6 completadas**; las derrotas cayeron en el nodo 5 (élite) y el 7 (jefe).

---

## 4. Personalidades

| Personalidad | Rasgo | Efecto |
|---|---|---|
| Valiente | Casi nunca huye | Umbral de huida muy bajo, más agresividad, menos precaución. |
| Cobarde | Huye ante cualquier desventaja | Umbral de huida alto, mucha precaución, poca agresión. |
| Astuto | Busca terreno favorable | Prioriza suelo propio, ventaja de tipo y mejores posiciones; más peso al terreno. |
| Leal | Protege a los aliados | Prioriza cubrir y acudir a llamadas de ayuda. |

La personalidad modifica umbrales de huida/recuperación, agresividad, precaución, peso del terreno, probabilidad de pedir ayuda y peso de protección. Todos los valores están en `PERSONALITIES`.

---

## 5. IA

### 5.1 Ciclo de decisión

- Cada criatura reevalúa cada **0.34 s** (con variación).
- Calcula una puntuación de utilidad para los estados.
- Aplica **histéresis** (+0.22 al estado actual) y un tiempo mínimo de **0.8 s** para evitar dudas constantes.
- Estados actuales: **pelear, huir, recuperarse, pedir ayuda, reposicionarse y recoger** (objetos del mapa).
- El texto de razonamiento es real: sale del mismo cálculo que elige el estado.

### 5.2 Factores

- Vida y energía.
- Ventaja de tipo contra rivales cercanos.
- Suelo actual y suelo disponible alrededor.
- Número de aliados y enemigos cercanos.
- Peligros, obstáculos y cobertura.
- Personalidad.
- Estado de aliados (heridos, amenazados, cubiertos).
- Objetos del mapa (pendiente).

### 5.3 Objetivos y coordinación

- **Foco de equipo:** se recalcula periódicamente; se prioriza el enemigo más rentable (vida baja, cerca, aturdido).
- **Astuto:** puede desviarse del foco para atacar una ventaja de tipo.
- **Rodear:** los atacantes reciben un ángulo de asedio alrededor del objetivo según su número e identificador.
- **Cubrir aliados heridos:** el Leal y los tanques pueden interponerse.
- **Llamada de ayuda:** una criatura herida avisa; los aliados cercanos responden y acuden.
- **Cobertura:** se buscan puntos con línea de visión bloqueada, rocas y suelo favorable.
- **Obstáculos:** el movimiento usa repulsión, waypoints de desvío y detección de atascos.

### 5.4 Nueva cooperación tanque ↔ aliado (en implementación)

Objetivo: que los tanques **razonen sobre el daño que recibiría un compañero** y se interpongan, y que los compañeros **decidan cubrirse detrás de un aliado más resistente**.

- Solo criaturas con rol Tanque o defensa ≥17 actúan como bloqueadoras.
- Para cada aliado amenazado se calcula el daño esperado del enemigo más peligroso:
  - Con las fórmulas reales de tipo, defensa, suelo y buffs.
  - `dañoAliado` vs `dañoTanque`.
- El tanque se ofrece como cobertura si:
  - Reduce el daño de forma significativa, o tiene mucha más durabilidad.
  - El golpe recibido no supera un porcentaje razonable de su vida actual.
  - El aliado está relativamente cerca y el enemigo está dentro de rango de amenaza.
  - No hay otro tanque ya cubriendo al mismo aliado.
  - Su personalidad lo permite (Leal y Valiente se implican más; Cobarde menos).
- Punto de intercepción: entre el peligro y el aliado, con separación lateral para no amontonarse.
- Si hay un proyectil en vuelo hacia el aliado, se detecta su trayectoria y el tanque intenta meterse en ella.
- El tanque puede seguir atacando desde la posición de cobertura.
- Los aliados frágiles eligen a un compañero más resistente y se colocan **detrás** de él respecto al enemigo; estado `reposicionar` con razón “me cubro tras X”.
- Se dibuja una línea/tether tenue y un escudo entre el que cubre y el cubierto.
- Si el aliado cubierto recibe un golpe, el guardián **absorbe el 52% del daño** (calculado con la defensa/tipo del guardián) cuando está a menos de ~104 px y sobre la línea del ataque. El golpe se reparte en dos números flotantes y puede matar al guardián.
- Registro: “X se interpone para cubrir a Y”, “Y se cubre tras X”, “X amortigua el golpe dirigido a Y”, “X cae protegiendo a un aliado”.
- Los tanques cubriendo a un aliado que se esconde detrás de ellos sí cuentan como guardianes (sin bloquear la cooperación).
- Se añadió un tether visual con icono de escudo.
- Riesgos a controlar: oscilación, dos tanques cubriendo al mismo aliado, pasividad y estancamiento. Mitigación: histéresis, penalización por duplicado, límites de distancia, furia/colapso.

**Estado:** implementado y probado en batallas simuladas: hay intercepción física de proyectiles, reparto de daño, registros de “amortigua”, tether y coberturas de soporte. Queda afinar el equilibrio y comprobar que no se produzcan estancamientos en composiciones extremas.

---

## 6. Nuevo rol: Sanador / potenciador — “Lumín”

- **Especie:** Lumín.
- **Tipo:** Planta.
- **Rol:** Sanador.
- **Estadísticas:** 134 PV, 94 velocidad, 15 ataque, 11 defensa.
- **Diseño:** flor luminosa pequeña, pétalos alrededor de la cabeza, cuerpo pálido y ojos grandes; sprite procedural original.
- **Comportamiento:** se mantiene atrás, busca cubrirse tras tanques, cura y potencia; cuando no tiene apoyo disponible, ataca.

### Movimientos

| Movimiento | Potencia | Coste | Alcance | Enfriamiento | Efecto |
|---|---:|---:|---:|---:|---|
| Polen | 11 | 5 | 305 | 1.65 s | Proyectil; ralentiza 1.4 s. |
| Remedio | 0 | 25 | 365 | 8 s | Cura 58 PV a un aliado. |
| Fervor | 0 | 20 | 345 | 9 s | +38% ataque durante 7 s a un aliado. |
| Barrera de polen | 0 | 18 | 345 | 10 s | -42% daño durante 7 s y cura 16 PV a un aliado. |

### Reglas de IA del Sanador

- Cura al aliado (o a sí mismo) con más vida faltante y dentro de alcance.
- Potencia preferentemente al atacante con más ataque y sin el buff activo.
- Protege al aliado más expuesto o herido.
- No repite buffs ya activos.
- Si no hay cura/buff disponible por enfriamiento o energía, usa Polen.
- Se comporta como criatura frágil: evita melee y busca cobertura.
- Su acción se muestra en el razonamiento: “curo a X”, “potencio a X”, “protejo a X”.

**Estado:** implementado. La IA cura al aliado más necesitado, potencia al mejor atacante, protege al más expuesto, no repite buffs y ataca con Polen cuando no hay apoyo disponible. Se muestran “curo a X”, “potencio a X” y “protejo a X” sobre la criatura y en el panel. Los buffs tienen icono y aura. Lumín entra en el roster, en el selector y en los equipos por defecto.

### 6.5 Evolución de criatura (implementado)

Cada criatura puede evolucionar **una vez por combate**.

- **Disparadores:** conseguir 2 bajas o recoger 2 Cristales de evolución.
- **Estadísticas:** +18% PV máximos, +12% ataque, +10% defensa y +5% velocidad. Se cura un 22% de la nueva vida máxima al evolucionar.
- **Ataques:** la evolución concede además la mejora de un ataque (si ya están todos mejorados, +2 ataque).
- **Formas:** nombre de forma por especie (Brasal Ígneo, Magmón Volcánico, Aqualis Abisal, Salpico Tormenta, Verdín Florecido, Tronzano Ancestral, Lumín Radiante, Chispín Tormenta, Voltán Galvánico).
- **Visual:** **sprite evolucionado propio para cada una de las 12 especies** (silueta, alas, llamas, cristales, flores, espinas, etc.), más grande, aura dorada, halo, estrella junto al nombre y tarjeta dorada en el panel “Equipos y mentes”. La cinemática usa ese sprite evolucionado.
- **Transición:** la cinemática muestra primero la forma base, un destello dorado y un cambio de escala, y después funde al sprite evolucionado. El juego permanece congelado durante todo el cambio.
- **Aviso:** cinemática a pantalla completa con retrato grande, anillo, rayos, chispas, nombre antiguo → forma nueva, bonus y barra de progreso.
- **La simulación se congela** durante la cinemática (2.6 s reales, independiente de la velocidad 2×/4×). La partida no avanza hasta que termina o se pulsa **Saltar**.
- Varias evoluciones simultáneas se encolan: se muestran una detrás de otra y el juego sigue congelado entre ellas.
- Si el combate termina con una evolución, la pantalla de resultado espera a que acabe la cinemática.
- El estado de la criatura se muestra como “¡he evolucionado!”; el Cristal de evolución sigue mejorando un ataque en cada recogida.
- El primer cristal indica el progreso “1/2” en el registro.

**Estado:** implementado y verificado visualmente. En 20 combates de prueba hubo 14 evoluciones: A 10 / B 10, media 20.6 s. Pendiente de equilibrar el snowball que puede generar.

### 6.6 Modo torneo de 3 rondas (implementado)

- **Modo:** selector en configuración: “Combate único” o “Torneo 3 rondas”.
- **Equipo del jugador:** Equipo A. El Equipo B se oculta y los rivales se generan automáticamente.
- **Rondas:** 2 rivales, 2 rivales y 3 rivales (el primero de la ronda 3 es una forma evolucionada).
- **Dificultad:** multiplicadores de estadísticas de 0.8 / 0.95 / 1.05 sobre la base; el jefe final añade la evolución.
- **Persistencia:** vida, vida máxima, ataque, defensa, velocidad, evoluciones, mejoras de ataques y cargas de evolución se conservan entre rondas. La energía y los enfriamientos se reinician.
- **Caídos:** las criaturas derrotadas quedan fuera; pueden volver con la recompensa Reanimar.
- **Recompensas entre rondas:** se ofrecen 3 de estas opciones:
  - **Vendas:** +45% de vida máxima a los supervivientes.
  - **Entrenamiento:** +2 ataque y +2 defensa permanentes.
  - **Cristal de evolución:** evoluciona a un superviviente o mejora uno de sus ataques.
  - **Reclutar:** añade una criatura aleatoria al equipo (máx. 6).
  - **Reanimar:** revive a un caído al 40% de su vida.
  - Si el equipo está muy herido se garantiza Vendas; si quedan pocos y hay caídos, se garantiza Reanimar.
- **Derrota:** pantalla de torneo perdido con **Reintentar ronda** (restaura el equipo al inicio de esa ronda), **Nuevo torneo** y **Cambiar equipos**.
- **Victoria:** pantalla de campeón con rondas superadas, daño total y supervivientes.
- **UI:** chip “🏆 Ronda X/3” durante el combate, pantalla de recompensas, progreso de pips y equipo persistente en el panel.

**Estado:** implementado. Verificado: victoria completa con equipo de 6, derrota y reintento de ronda, persistencia de evolución y HP, recompensas y campeón. Pendiente de ajustar dificultad con más partidas y de probar el layout móvil del torneo.

### 6.7 Laboratorio de balance (implementado)

- **Modo:** tercer botón de configuración, “🔬 Laboratorio”.
- Simula el enfrentamiento actual **20, 50 o 100 veces** con la IA, la arena seleccionada y sin cinemáticas.
- Progreso en vivo con barra y contador; se puede cancelar.
- Resultados:
  - Winrate del Equipo A / B / empates y barra comparativa.
  - Número de combates, duración media/mín/máx, letales del 1%, evoluciones y objetos recogidos.
  - Tabla por criatura: combates, daño total, daño medio, bajas, curación, porcentaje de supervivencia y número de evoluciones.
- Botones para repetir la tanda o cerrar y ajustar equipos.
- La simulación corre en segundo plano con `setTimeout`, un combate por turno, para no bloquear la interfaz.
- `BattleMon.simulate` desactiva las cinemáticas de evolución; el laboratorio también.

**Estado:** implementado y verificado con 20 combates. En la muestra: Equipo A 35% / Equipo B 65%, duración media 0:25, 7 letales, 14 evoluciones y 27 objetos. El laboratorio confirma que el balance por defecto sigue siendo mejorable.

### 6.8 Replays, semillas y enlaces compartibles (implementado)

- La simulación usa **paso fijo de 1/60 s**. La velocidad 0.5×/1×/2×/4× solo cambia cuántos pasos se ejecutan por frame, no el orden de los pasos.
- Esto hace que **misma semilla + mismos equipos + misma arena = mismo combate**, incluso tras pausas o cambios de velocidad.
- **Campo de semilla** en configuración (solo combate único): se puede escribir, generar al azar o borrar.
- La semilla usada se muestra en el resultado.
- Botón **Copiar enlace** en el resultado: codifica en el hash de la URL la semilla, la arena real y ambos equipos.
- Al abrir un enlace `#replay=...`, el juego carga equipos/arena/semilla y **lanza la repetición automáticamente**.
- El enlace se copia al portapapeles si el navegador lo permite; si no, se muestra en un cuadro para copiarlo a mano.
- El hash se limpia después de cargar para que recargar no reinicie la repetición.
- Probado con la misma semilla dos veces: mismo ganador, tiempo, daño y HP de cada criatura.

---

## 7. Objetos del mapa (implementado)

Objetivo: que cada cierto tiempo aparezcan elementos que ayuden a evolucionar ataques o a mejorar estadísticas (ataque, defensa, vida y energía).

### 7.1 Reglas implementadas

- Primera aparición a los **4 s**.
- Nueva aparición cada **8.5–12.5 s**.
- Máximo **4 objetos activos**.
- Desaparecen a los **26 s** con parpadeo de aviso en los últimos 4 s.
- Posición aleatoria transitable, fuera de obstáculos, lava y charcos, a cierta distancia de otras criaturas y objetos.
- Ambos equipos pueden recogerlos; la IA decide si merece la pena por valor, distancia, riesgo y estado.
- Se recogen al pasar por encima (radio ~31 incluyendo el cuerpo).
- Cada objeto tiene cristal, icono, etiqueta, aura, haz de luz y partículas.
- Registro al aparecer y al recogerse, con texto flotante.

### 7.2 Tipos implementados

| Objeto | Efecto | Uso de IA |
|---|---|---|
| Esencia de poder | +3 ataque permanente (tope +12). | Prioridad media; más para atacantes. |
| Esencia de guardia | +3 defensa permanente (tope +12). | Prioridad media; más para tanques. |
| Néctar vital | Cura 35 PV + 8 PV máximos (tope +40 PV máximos). | Alta si vida baja. |
| Cristal de energía | +55 energía; si ya está llena, cura 14 PV. | Alta si energía baja. |
| Cristal de evolución | Mejora un ataque (+35% potencia, -15% enfriamiento) y suma 1 carga de evolución de criatura; con 2 cargas, la criatura evoluciona. | Alta a partir del medio combate. |

### 7.3 Límites anti-snowball

- Como máximo una evolución por criatura y movimiento.
- Topes: +12 ataque, +12 defensa, +40 PV máximos por criatura.
- Si no quedan movimientos evolucionables, el cristal de evolución da +2 ataque (o cura 20 PV si el ataque también está al tope).
- Al alcanzar un tope de ataque/defensa, el objeto cura 18 PV.

### 7.4 IA de recogida

- Nuevo estado **`recoger`** con razones “recojo poder / guardia / vitalidad / energía / evolución”.
- Puntuación según tipo de objeto, vida/energía, distancia, riesgo de enemigos cerca del objeto y coste de abandonar una cobertura.
- El estado es pegajoso mientras el objeto exista para evitar oscilaciones.
- Al recoger: aplicar, mostrar partículas/texto, registrar y volver a decidir.
- Los objetos de evolución hacen que la criatura muestre un aura violeta y partículas.
- La IA puede atacar mientras se desplaza a recoger.

**Estado:** implementado y probado en simulaciones; las criaturas recogen objetos y se ven los avisos. Pendiente de ajustar frecuencia/impacto de balance tras nuevas pruebas.

---

## 8. Arquitectura técnica

### 8.1 Un solo archivo

`index.html` contiene:

1. CSS con variables para tema claro/oscuro.
2. Estructura de pantallas y paneles.
3. JavaScript con secciones:
   - Balance y datos.
   - Utilidades.
   - Arenas y suelos.
   - Combate.
   - IA.
   - Sprites y render.
   - Interfaz y arranque.

### 8.2 Constantes centralizadas

- `BALANCE`: daño, tipos, terreno, efectos, tiempos de IA, furia, colapso, partículas, registro.
- `TYPES`: colores, iconos y ventajas.
- `PERSONALITIES`: umbrales y pesos.
- `SPECIES`: estadísticas, rol, movimientos y descripción.
- `MOVES`: potencia, coste, alcance, enfriamiento, efecto y tipo de lanzamiento.
- `ARENAS` y `THEME_CONFIG`: temas, peligros y obstáculos.

### 8.3 Separación IA / render

- La simulación no depende del canvas.
- `BattleMon.simulate(setup, segundos)` ejecuta combates sin render para pruebas de balance.
- `BattleMon.app` está expuesto temporalmente para pruebas; se puede retirar al final.

### 8.4 Depuración

```js
BattleMon.simulate({
  teams: { A: [...], B: [...] },
  arena: "aleatoria"
}, 180);
```

Devuelve ganador, tiempo, supervivientes, daño, letales, semilla y estado de cada criatura.

---

## 9. Estado de implementación

| Sistema | Estado |
|---|---|
| Pantalla de configuración 1–6 vs 1–6 | ✅ |
| Selección de especie/personalidad/nombre | ✅ |
| Arenas predefinidas + aleatoria + semilla | ✅ |
| Suelos, lava, charcos, rocas y muros | ✅ |
| Combate en tiempo real y proyectiles | ✅ |
| Tipos, ventaja/desventaja, suelo | ✅ 4 tipos: Fuego, Agua, Planta, Eléctrico |
| Eléctrico: Chispín, Voltán, arena Tormenta | ✅ implementado |
| Pira, Nimbo y Zarza (Artillera/Sanadora/Controladora) | ✅ implementado |
| Sprites evolucionados únicos para las 12 especies | ✅ implementado |
| Transición visual base → evolución | ✅ implementado |
| Eventos vivos: meteoros, tormenta y lluvia vital | ✅ implementado |
| Animaciones para los 48 movimientos | ✅ implementado |
| Curas/buffs de área y ataques multiobjetivo | ✅ implementado |
| Semillas, enlaces de repetición y paso fijo determinista | ✅ implementado |
| Contratos de combate, reto del día y modo aleatorio | ✅ implementado |
| Reliquias por criatura (11 + sin reliquia; 3 con disparadores) | ✅ implementado |
| Sinergias automáticas por tipo/rol | ✅ implementado |
| Expedición roguelite de 7 nodos con descanso, tienda y evento | ✅ implementado |
| Guardado y reanudación de expedición | ✅ implementado |
| 4 movimientos por especie | ✅ |
| Efectos: quemar, ralentizar, aturdir, curar, defender, empujar | ✅ |
| Letal 1% con aviso claro | ✅ |
| IA de 6 estados + histéresis | ✅ |
| Personalidades | ✅ |
| Foco, ayuda y cobertura de aliados | ✅ base |
| Cooperación tanque ↔ aliado (bloqueo, guardia y esconderse) | ✅ implementado; falta pulir equilibrio |
| Sanador Lumín | ✅ implementado |
| Objetos del mapa | ✅ implementado |
| Buff de ataque y protección de aliados | ✅ |
| Recolección de objetos por IA (`recoger`) | ✅ |
| Evolución de criatura (2 bajas / 2 cristales) | ✅ implementado; ajustar snowball |
| Modo torneo de 3 rondas | ✅ implementado; ajustar dificultad y móvil |
| Recompensas y persistencia del torneo | ✅ |
| Laboratorio de balance (20/50/100 sims) | ✅ implementado |
| Registro, pausa, velocidad, resultado | ✅ |
| Guardado local y atajos | ✅ |
| Tema claro/oscuro/auto | ✅ |
| Responsive | ✅ 390/768/1000; cabecera de batalla en dos filas en móvil |
| Balance | ✅ Con reliquias y sinergias: defaults A 52,7% / B 47,3% en 600 sims. Reliquias 46,6–50,9% y sinergias controladas 50–57,5%; el meta 3v3 aleatorio sigue en observación por varianza de composición. |
| Documentación | ✅ este archivo |

---

## 10. Pruebas realizadas

- 20 simulaciones 3v3 iniciales: todas terminaron; media ~30 s; 7 letales de 1%.
- Aparición real de estados: pelear, huir, recuperar, ayuda, reposicionar y recoger.
- Registro de “pido ayuda”, “acudo a”, “cubro a”, “busco suelo de…”.
- Nuevo soporte: Lumín cura, potencia, protege y ataca; se ve “curo/potencio/protejo a X”.
- Guardia: se registran “amortigua el golpe dirigido a…” y “cae protegiendo a un aliado”. El tanque absorbe el 52% del daño.
- Tether de escudo visible entre guardián y protegido.
- Objetos: aparecen, se recogen, aplican stats/energía/evolución y aparecen en el registro. Una batalla registró evolución de “Ola de marea”.
- Lumín sobrevivió en una prueba gracias a cubrirse tras Tronzano y a la guardia.
- Banner de golpe letal verificado visualmente.
- Pantalla de resultado y revancha verificadas.
- Sin errores de consola tras varias batallas y cambios de pantalla.
- Captura de configuración en 390 px, 768 px y 1000 px; cabecera móvil corregida a dos filas.
- Captura de batalla en 390 px: arena pequeña, pero registro y panel de mentes legibles.
- Balance de composiciones: los defaults actuales son A (Brasal/Tronzano/Lumín) vs B (Magmón/Chispín/Verdín). 100 simulaciones: A 51 / B 49, media 25.7 s.
- 200 combates 3v3 aleatorios tras ajustes: 199 terminaron; duración media 31.0 s; winrate por especie entre 43.8% y 57.4%.
- Cambios de balance: HP/defensa de Salpico, Chispín, Nimbo, Verdín y Zarza; daño de Burbuja/Salto/Dardo, Esporas/Latigazo/Raíces, Meteoro; nerf de Magmón/Aqualis/Lumín.
- 1v1: los duelos favorecen a Verdín/Zarza/Brasal/Magmón; los supports rinden más en 3v3. No se busca que todos empaten en 1v1.
- 10 combates con guardia y pickups: 27 intercepciones de proyectil, 41 absorciones de guardia, 18 objetos recogidos y 4 evoluciones de ataque. Sin errores.
- 20 combates con evolución de criatura: 14 evoluciones (7 formas distintas), A 10 / B 10, media 20.6 s.
- Banner, aura, corona, nombre con ✦ y tarjeta dorada verificados visualmente.
- Cinemática de evolución verificada: el tiempo de batalla queda congelado, el overlay se muestra 2.6 s, se puede saltar, se encolan dos evoluciones y la partida se reanuda después.
- `BattleMon.simulate` desactiva las cinemáticas para que las pruebas de balance no se detengan.
- Colapso probado forzando el tiempo: activa daño creciente y termina una partida de sanadores en ~12 s desde el colapso.
- Prueba de UI: añadir/quitar criaturas, equipo vacío desactiva el botón, aleatorio repuebla a 3 y el botón vuelve a activarse.
- Torneo completo con 6 criaturas: rondas 2/2/3, recompensa de cristal, evolución persistente, ronda final con jefe evolucionado y pantalla de campeón con 5 supervivientes.
- Torneo por defecto (3 criaturas): ronda 1 ganada, recompensa de Vendas, ronda 2 perdida; pantalla de derrota con opción Reintentar ronda.
- Reintento probado con un equipo de 1 criatura: restaura la ronda, el historial fallido se descarta y la batalla vuelve a empezar.
- Modo único sigue funcionando; el Equipo B se oculta en modo torneo y reaparece al cambiarlo.
- Sin errores de consola en las pruebas de torneo.
- Laboratorio probado con 20 combates: resultados, tabla por criatura, winrate, progreso y cierre sin errores.
- Cambio laboratorio → combate único → equipos visibles verificado.
- Eléctrico: multiplicadores comprobados (Eléctrico→Agua ×2, Planta→Eléctrico ×2, Eléctrico→Planta ×0.5, Fuego↔Eléctrico ×1).
- Arena Tormenta generada con los 4 tipos de suelo; bonus eléctrico ×1.3/×1.15 y penalización de Agua ×0.85/×0.9.
- Combate 3v3 con Chispín/Voltán/Lumín vs Aqualis/Salpico/Verdín en Tormenta: terminó, ganó A, sin errores de consola.
- Sprites de Chispín y Voltán generados correctamente.
- Pira, Nimbo y Zarza: sprites generados, roles Artillera/Sanadora/Controladora y combate 3v3 sin errores.
- Eventos: aviso visual de Lluvia de meteoros verificado, chip y banner; los tres tipos participan en simulaciones.
- Semilla 123456789 simulada dos veces: mismo ganador, tiempo, daño y HP por criatura.
- Enlace `#replay` cargado: equipos, arena, semilla y batalla automática correctos; hash limpiado después.
- Pruebas de laboratorio con paso fijo actualizadas.
- Sprites evolucionados de Aqualis/Pira/Chispín comprobados en combate; siluetas y ornamentos distintos al sprite base.
- Animaciones de ola, meteoro y rayo comprobadas en una captura con los tres proyectiles simultáneos.
- Haces de curación/buff añadidos y renderizados.
- Transición de evolución comprobada en capturas: base Pira → destello → Pira Solar.
- Los 12 evolucionados tienen diferencias de píxeles respecto a su forma base (186–360 píxeles distintos).
- Terremoto, látigo, sobrecarga, bendición y buff renderizados en una prueba conjunta sin errores.
- Cura grupal probada: `Lluvia cura` recuperó vida a 4 aliados en un mismo lanzamiento.
- Cleave probado: `Golpe de rama` alcanzó a 2 enemigos cercanos al objetivo.
- Haces secundarios y anillo de área verificados sin errores.
- Contratos: 80 combates 3v3 aleatorios por contrato (560 en total). Todos terminaron salvo 3 empates; duración media 24,6–32,2 s; sin sesgo sistemático de bando.
- Regresión final tras aplicar Sequía también a curas de objetos y evolución: 25 combates por contrato (175), 174 terminados, sin errores.
- Furia temprana: el umbral baja de 72 s a 18 s; con 120 combates 3v3 la media fue 32,1 s y el reparto A/B quedó 57/63, sin sesgo de bando.
- Clima vivo: el primer evento pasó de 16,7 s a 7,5 s en la misma semilla; el resto de contratos modificó curación, daño, velocidad o estados sin errores.
- Reto del día: misma fecha → misma semilla, mismo contrato y los mismos 6 equipos únicos al recargar.
- Contrato comprobado en combate único, torneo (persiste las 3 rondas) y laboratorio; banner, chip de HUD y registro visibles.
- Sin errores de consola en las pruebas de contratos.
- Reliquias: stats comprobados (Brasal 21→24 ATK con Brasa, 12→14 DEF con Coraza, 138→155 PV con Semilla, 96→108 VEL con Pluma, 100→110 energía con Batería).
- Colmillo cruel: el daño estimado a un rival al 30% de vida fue exactamente ×1,20 respecto al mismo rival a vida completa.
- Amuleto sereno: una quemadura de 4,2 s pasó a 2,94 s (−30%), sin acortar buffs aliados.
- Corazón de combate: un derribo curó 8 PV a un Brasal de 138 PV máximos (6%).
- Espinas: un golpe de 30 daño devolvió 5 al atacante (15%) y no se encadenó con otra reacción.
- Vínculo: una curación de 52 PV a un aliado curó 18 PV al lanzador (35%) y no se activó al autocurarse.
- Brújula: recoger un objeto dio +12 energía y +4 PV (3% de 138) además del efecto normal.
- Las tres reliquias de disparador muestran texto y partículas propios; 300 combates 3v3 aleatorios con las 11 reliquias terminan sin errores.
- Estado de torneo: exportar e importar una criatura con reliquia mantiene HP/ATK/DEF/VEL/energía sin aplicar la reliquia dos veces.
- Replay: el enlace conserva contrato y reliquia de cada criatura; el laboratorio muestra el icono de reliquia junto a cada una.
- 400 combates 3v3 con reliquias aleatorias: especies entre 44,6% y 56,2%; reliquias entre 46,6% y 50,9% de winrate.
- Defaults con reliquias (A: Tronzano Coraza, Lumín Batería; B: Magmón Brasa, Chispín Colmillo, Verdín Corazón): 400 combates, A 201 / B 199, media 25,7 s.
- Sin errores de consola tras cambiar reliquias, iniciar combate, torneo, laboratorio y replay.
- Sinergias: los defaults detectan Raíces en A y Armonía en B; los chips de configuración, panel de combate, iconos de spawn y registro coinciden.
- Composición Brasal/Magmón/Tronzano/Lumín activa a la vez Fuego, Planta y Tanque; los tres bonus se aplican sin errores.
- Coro probado con Lumín y Nimbo: `Remedio` curó 52 → 58 PV (+12%) respecto al mismo lanzador sin sinergia.
- Estado de torneo con sinergia: exportar e importar una criatura mantiene HP/ATK/DEF/VEL/energía y no aplica Raíces dos veces.
- Pruebas controladas de sinergia (misma composición, sinergia en un solo bando): Planta 56%, Muralla 56,5%, Circuito 57,5%, Vanguardia 57%, Armonía 50%.
- Defaults con reliquias y sinergias: 600 combates, A 316 / B 284 (52,7% / 47,3%).
- Expedición: briefing con 7 nodos, 4 arenas de combate distintas y 3 contratos distintos; nodo 1 siempre Combate limpio.
- Flujo completo verificado: combate → recompensa → descanso/evento/tienda → siguiente combate; chip `🧭 Expedición N/7` y pantalla final de ruta completada.
- 10 runs automáticas con el equipo por defecto, hasta 2 compras por tienda: 6 completadas; derrotas en nodo 5 (élite) y nodo 7 (jefe).
- Recompensas de combate probadas: Vendas cura y revive, Entrenamiento sube stats y PV, Cristal evoluciona a Tronzano y conserva la vida.
- Descanso probado: curación, entrenamiento, rebuscar chispas y revivir a un caído.
- Evento probado: fuente, forja con éxito y fallo, y círculo druídico con PV máximos.
- Tienda probada: chispas ganadas, compra de Elixir (12), re-render con saldo actualizado y salida con Continuar.
- Abandonar expedición vuelve a configuración y limpia el estado de la run.
- El estado de cada criatura (vida, stats, evolución, reliquia y sinergia) se conserva entre nodos sin aplicar bonus dos veces.
- Sin errores de consola en briefing, 7 nodos, recompensas, descanso, tienda, evento, derrota, victoria y abandono.
- Guardado: al recargar en briefing aparece “Continuar la run” y se recupera la ruta, equipo, estado, chispas y sinergia.
- Guardado en combate: la run se reanuda en el nodo actual desde el inicio, sin guardar el estado interno del combate.
- Guardado en recompensa, siguiente nodo y descanso: al recargar se recupera exactamente esa pantalla y no se duplican monedas ni recompensas.
- Guardado en tienda: se conservan chispas, objetos comprados y el mensaje de compra tras recargar.
- Descartar elimina el guardado; terminar, abandonar o volver a configuración también lo limpia.

---

## 11. Pendientes inmediatos (orden de trabajo)

1. ~~Terminar el Sanador Lumín~~ ✅.
2. ~~Probar y ajustar la cooperación tanque ↔ aliado~~ ✅ base; queda:
   - Medir impacto real de la guardia en varias composiciones.
   - Detectar y corregir posibles estancamientos en equipos extremos.
3. ~~Implementar objetos del mapa~~ ✅; queda:
   - Ajustar frecuencia/cantidad y valor de los objetos.
   - Verificar que la IA no se obsesiona con un objeto inalcanzable.
4. ~~Rebalancear~~ ✅: 200 sims base (43.8–57.4%) y 400 con reliquias (especies 44.6–56.2%; defaults 201/199). Seguir vigilando torneo y composiciones extremas.
5. Contratos: probar combinaciones con torneo completo y equipos de soporte; vigilar Sequía y Sobrecarga. El contrato se fija al empezar el torneo y no cambia entre rondas.
6. ~~Reliquias~~ ✅ primera fase (8 pasivas).
7. ~~Sinergias de equipo por tipo/rol~~ ✅ primera fase (8 automáticas); queda vigilar el meta aleatorio y valorar sinergias de 3 piezas.
8. ~~Expedición roguelite~~ ✅ versión actual de 7 nodos con arenas, contratos, descanso, evento, tienda y guardado.
9. ~~Reliquias con disparadores~~ ✅ Espinas, Vínculo y Brújula.
10. ~~Nodos alternativos de expedición~~ ✅ descanso, tienda con chispas y evento.
11. ~~Guardado y reanudación de expedición~~ ✅ en `battlemon.expedition.v1`.
12. Siguientes partes: más variantes de evento/tienda y, si se quiere, guardado de torneo.
13. QA final: consola, rendimiento, responsive, guardado, atajos, partidas largas (furia/colapso).
14. Limpiar archivos de prueba (`responsive-test.html`, `responsive-battle-test.html`) cuando ya no se necesiten.
15. Añadir un README breve de uso si se quiere separar de este documento.

---

## 12. Registro de decisiones y cambios

### 2026-11-27

- Se crea el proyecto y la base de un solo archivo.
- Se implementan tipos, arenas, combate, IA de utilidad, personalidades, efectos, letal 1%, registro, pausa/velocidad, resultado, guardado y temas.
- Se decide usar criaturas originales en vez de modelos de Pokémon.
- Se añade cooperación tanque ↔ aliado: intercepción, guardia del 52% del daño, esconderse tras aliados y tether visual.
- Se añade Lumín, rol Sanador / potenciador, con cura, buff de ataque, buff de defensa, ataque básico y razonamiento de acción.
- Se implementan objetos del mapa: poder, guardia, vitalidad, energía y evolución; generación periódica, recogida por IA y límites.
- Se añade el estado `recoger` y su representación en UI.
- Se corrige la cabecera móvil (dos filas en batalla) y se probó el layout 390/768/1000.
- Se actualizan los equipos por defecto para mostrar a Lumín.
- Se añade evolución de criatura por 2 bajas o 2 cristales: formas, stats, aura, corona, banner y tarjeta evolucionada.
- Se añade cinemática de evolución que pausa la simulación, con cola y botón Saltar.
- Se añade el modo torneo de 3 rondas: equipo persistente, rivales automáticos, recompensas, reintento y campeón.
- Se añade el laboratorio de balance con 20/50/100 simulaciones, winrate y rendimiento por criatura.
- Se añade el cuarto tipo elemental Eléctrico, Chispín, Voltán y la arena Tormenta.
- Se amplía el roster con Pira, Nimbo y Zarza (roles Artillera, Sanadora, Controladora).
- Se añaden eventos vivos de arena: meteoros, tormenta eléctrica y lluvia vital.
- Se añaden semillas manuales, enlaces de repetición y paso fijo determinista.
- Se añaden sprites evolucionados únicos para las 12 especies.
- Se añade la transición visual base → destello → forma evolucionada en la cinemática.
- Se añaden estilos visuales para los 48 movimientos: proyectiles, cuerpo a cuerpo, áreas, dash, auras, curas y buffs.
- Se añaden curas/buffs de área y ataques multiobjetivo (cleave) para los movimientos que lo justifican.
- Se hace una ronda de balance con 200 combates 3v3 y 1v1: stats, daño de movimientos, curación y equipos por defecto.
- Se publica el proyecto en GitHub: https://github.com/DanielCB096/Game
- Se crea este documento para conservar todas las decisiones.

### 2026-11-30

- Se consulta a ChatGPT, Claude y Gemini con dos rondas (propuestas y crítica cruzada) sobre el siguiente bloque de contenido.
- Las tres respuestas convergen en **reglas globales por combate** antes que nuevas criaturas, reliquias o talentos.
- Se implementan 7 contratos (incluido Combate limpio) con un objeto central `battle.mods` y puntos de aplicación ya existentes.
- Se añade el **Reto del día**: semilla, contrato y equipos deterministas a partir de la fecha local.
- Se integra el contrato en combate único, torneo, laboratorio, repeticiones y HUD (banner, chip, registro y resultado).
- Se dejan para una segunda fase reliquias, objetos equipables, talentos y una expedición roguelite: mucho coste de balance para el beneficio visible.
- Se valida con 560 combates 3v3 (80 por contrato), sin errores de consola y sin sesgo de bando apreciable.
- **Fase 2:** se añaden 8 reliquias pasivas por criatura (ataque, defensa, vida, velocidad, energía, resistencia a estados, ejecución y cura al derribar).
- Se eligen desde la configuración, se guardan y se muestran en canvas, panel de equipo y laboratorio; el replay y el torneo las conservan.
- Se ajustan los equipos por defecto a reliquias distintas por bando y se valida con 400 combates: A 201 / B 199, media 25,7 s.
- Se mantiene el balance aleatorio: 400 combates 3v3 con reliquias aleatorias dejan las especies en 44,6–56,2% y las reliquias en 46,6–50,9%.
- **Fase 3:** se añaden 8 sinergias automáticas de equipo: 4 por tipo, 3 por rol (Tanque/Veloz/Sanador) y Armonía por diversidad.
- Las sinergias se muestran en configuración, panel de combate, spawn y registro; se acumulan tipo + rol y Armonía solo actúa como premio de diversidad.
- Se ajustan con pruebas controladas (misma composición, sinergia en un bando) y los defaults quedan en A 52,7% / B 47,3% sobre 600 combates.
- **Fase 4:** se añade la Expedición roguelite (inicialmente 5 nodos; ampliada a 7 en la fase 6) con ruta de arenas y contratos, recompensas entre nodos, vida/evoluciones persistentes y pantalla de victoria/derrota.
- La expedición usa hasta 3 criaturas del Equipo A, oculta Equipo B y las barras de semilla/contrato, y muestra el progreso con un chip propio.
- Se valida con 10 runs automáticas: 5 completadas, derrotas en nodos 3-5.
- **Fase 5:** se añaden 3 reliquias con disparadores: Espinas (refleja daño al recibir golpe), Vínculo (autocura al curar aliados) y Brújula (bonus al recoger objetos).
- Se prueba cada disparador por separado y 300 combates 3v3 con las 11 reliquias, sin errores de consola.
- **Fase 6:** la expedición pasa a 7 nodos con descanso, evento y tienda; se añaden chispas, compras múltiples y nodos sin combate intercalados.
- Se valida el flujo completo de los 7 nodos y 10 runs automáticas con 6 completadas.
- **Fase 7:** se añade guardado de la expedición en `battlemon.expedition.v1`, con reanudación por fase (briefing, combate, recompensa, siguiente nodo, descanso, tienda y evento).
- Al recargar se ofrece “Continuar la run”; un combate interrumpido se reinicia desde el inicio del nodo. El guardado se borra al terminar, abandonar, descartar o volver a configuración.
- Se prueba la reanudación en cada fase, incluida una compra de tienda con chispas y objeto ya comprado.

---

## 13. Cómo ejecutar

Abrir `C:\proyectos\Game\index.html` en un navegador moderno. No requiere servidor ni instalación.

El guardado usa `localStorage`. Algunos navegadores aíslan el almacenamiento de `file://` entre recargas; si se quiere persistencia garantizada, servir la carpeta por HTTP:

```powershell
cd C:\proyectos\Game
python -m http.server 8765
# http://127.0.0.1:8765/index.html
```

Controles durante el combate:

- `Espacio`: pausa / continuar.
- `1`, `2`, `3`, `4`: velocidad 0.5×, 1×, 2×, 4×.
- `R`: repetir combate.
- `Esc`: volver a configuración.
- Botones: pausa, velocidad, repetir, equipos, tema.
