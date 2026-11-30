# Battle Mon — Documento de diseño y estado

> Documento vivo. Todo lo que se decide, se implementa o se propone debe quedar aquí para no perderlo.
> Última actualización: 2026-11-28

---

## 1. Ficha del proyecto

- **Nombre:** Battle Mon.
- **Formato:** un solo archivo `index.html` con HTML, CSS y JavaScript; canvas 2D; sin dependencias externas.
- **Género:** simulador de combate entre dos equipos de criaturas controladas por IA.
- **Jugador:** no controla durante el combate. Arma equipos, elige arena y observa.
- **Idioma:** español.
- **Persistencia:** `localStorage` para equipos, arena, tema y sonido.
- **Atajos:** `Espacio` pausa, `1–4` velocidad, `R` repetir, `Esc` volver a equipos.
- **Sonido:** efectos sintetizados con WebAudio, sin archivos; botón de silencio persistente.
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
- **Planta** vence a **Agua**.
- Ventaja: daño ×2. Desventaja: ×0.5. Neutro: ×1.
- Se pueden añadir tipos en el futuro; el diseño debe permitirlo.

### 3.2 Criaturas

Cada criatura tiene:

- Vida, energía (100), velocidad, ataque y defensa.
- 4 movimientos base con potencia, coste, alcance, enfriamiento y efecto opcional; algunas especies tienen un 5.º movimiento de movilidad.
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
- **Remate letal:** **1,5 % por golpe cuando el objetivo está al ≤20 % de vida**, con un máximo de un remate por equipo y combate. Mata al instante. No se aplica a daño por quemadura, lava ni colapso. Se anuncia con banner, flash, sacudida, partículas, texto grande y entrada de registro.

### 3.4 Suelos y peligros

- Suelo del mismo tipo que la criatura: daño ×1.3 y velocidad ×1.15.
- Suelo del tipo que vence a la criatura: daño ×0.85 y velocidad ×0.9.
- Suelos mezclados mediante ruido; arena predefinida o aleatoria.
- **Lava:** daño continuo; las criaturas de Fuego son inmunes.
- **Charco:** ralentiza; las criaturas de Agua son inmunes.
- **Rocas y muros:** bloquean movimiento, bloquean proyectiles y sirven de cobertura (línea de visión).

### 3.5 Arenas

- Volcán, Laguna, Bosque, Ruinas y Aleatoria.
- Generación con semilla; la misma semilla reproduce la misma arena y combate.
- Obstáculos y peligros se colocan evitando zonas de salida y solapamientos.

### 3.6 Movimiento y combate

- Movimiento continuo con aceleración, separación entre criaturas y resolución de colisiones.
- Proyectiles con velocidad, radio, alcance y posible área.
- Los proyectiles pueden ser **bloqueados por el cuerpo de un aliado del objetivo**: la intercepción física ya funciona porque el proyectil impacta a cualquier criatura del equipo contrario al lanzador.
- Los ataques cuerpo a cuerpo requieren línea de visión.
- Energía se regenera con el tiempo; recuperarse la acelera y da vida por segundo.
- **Furia:** a los 32 s todo el daño aumenta progresivamente.
- **Colapso:** a los 55 s toda la arena hace daño porcentual creciente, la regeneración de recuperarse se detiene y las curas se reducen al 35 % para garantizar que el combate termina.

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
- **Estadísticas:** +8 % PV máximos, +5 % ataque, +4 % defensa y +2 % velocidad. Se cura un 12 % de la nueva vida máxima al evolucionar. Además, los supervivientes ganan 1 carga de evolución cuando cae un aliado: la evolución funciona también como remontada.
- **Ataques:** la evolución concede además la mejora de un ataque (si ya están todos mejorados, +2 ataque).
- **Formas:** nombre de forma por especie (Brasal Ígneo, Magmón Volcánico, Aqualis Abisal, Salpico Tormenta, Verdín Florecido, Tronzano Ancestral, Lumín Radiante).
- **Visual:** sprite más grande, aura dorada, halo, corona de tres puntas, estrella junto al nombre y tarjeta dorada en el panel “Equipos y mentes”.
- **Aviso:** cinemática a pantalla completa con retrato grande, anillo, rayos, chispas, nombre antiguo → forma nueva, bonus y barra de progreso.
- **La simulación se congela** durante la cinemática (2.6 s reales, independiente de la velocidad 2×/4×). La partida no avanza hasta que termina o se pulsa **Saltar**.
- Varias evoluciones simultáneas se encolan: se muestran una detrás de otra y el juego sigue congelado entre ellas.
- Si el combate termina con una evolución, la pantalla de resultado espera a que acabe la cinemática.
- El estado de la criatura se muestra como “¡he evolucionado!”; el Cristal de evolución sigue mejorando un ataque en cada recogida.
- El primer cristal indica el progreso “1/2” en el registro.

**Estado:** implementado y verificado visualmente. En 20 combates de prueba hubo 14 evoluciones: A 10 / B 10, media 20.6 s. El efecto bola de nieve se midió y se redujo: con los bonus antiguos el primer equipo en evolucionar ganaba el 98.2 % de las veces (300 combates); con los bonus actuales baja al 92.9 %, y la referencia sin evolución (llegar antes a 2 bajas) es 84.4 %. Sigue siendo una ventaja fuerte, pero deja margen a remontadas.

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

### 8.5 Sonido

- Motor propio con WebAudio; **cero archivos de audio**.
- El contexto se crea y reanuda con el primer gesto del usuario (política de autoplay).
- Efectos sintetizados: interfaz, inicio, impactos (normal y con ventaja), guardia, curación, buff, aturdimiento, recogida, evolución, golpe letal, muerte, llamada de ayuda y fin de combate.
- Cada efecto tiene un **intervalo mínimo real** (`AUDIO.limits`) para no saturar a 4×; un compresor y un master a 0.42 controlan el volumen.
- Silencio con el botón `🔊/🔇`; se guarda en `localStorage` (`battlemon.sound`).
- `BattleMon.simulate` activa `AUDIO.simulating` para que las pruebas de balance no reproduzcan nada.

#### Música de batalla (motor independiente, mismo master)

- **Original y procedural:** no hay samples ni melodías de terceros. Todo son osciladores, ruido filtrado y envolventes programadas con `AudioContext.currentTime`.
- **Formato:** 132 BPM, 4/4, **Re menor** con Sol menor y **La mayor (Do#)** al cerrar el ciclo; loop de **8 compases (14,55 s)** que puede repetirse sin costura. Motivo original de 8 compases.
- **Capas:** bajo (saw filtrado), arpegio (square), pad (3 saw desafinados), melodía (triangle), percusión (bombo, caja y charles de ruido) y capa extra (pulsos, gestos orquestales y transiciones).
- **Estados e intensidad:**
  - `intro`: pad, bajo largo, charles suaves y melodía de dos compases. Dura hasta 2 compases al empezar.
  - `normal`: entra el arpegio, la melodía completa y la percusión.
  - `peligro`: cualquier criatura viva al **≤30 % de vida** o `battle.sudden` (furia a los 32 s). Sube arpegio, percusión, melodía con octava y pulso de tensión. Se mantiene 3,5 s con histéresis para evitar parpadeo.
  - `colapso`: `battle.collapse` (55 s). Bajo en corcheas, pad denso, melodía casi retirada, alarmas de tritono y percusión más agresiva.
  - `victoria`: al mostrar el resultado; para el loop y lanza una **fanfarria en Re mayor (tercera picarda)** distinta de la música de fondo.
- **Transiciones musicales:** el estado se confirma siempre al inicio de compás y las capas se mezclan con rampas de 0,22 s. La entrada a peligro/colapso lleva un gesto orquestal en la frontera.
- **Eventos:**
  - Golpe letal: ducking del bus a 0,3 durante 0,65 s.
  - Cinemática de evolución: ducking durante 2,85 s; al empezar suena un riser y al terminar/saltar, un chime ascendente y se libera el ducking.
  - Fin de combate: fanfarria aparte; no se solapa con el loop al repetir porque el reinicio mata las voces activas.
- **Mezcla:** bus propio → compresor (−20 dB, ratio 4) → limitador (−4 dB, ratio 20) → master. Nivel medido: pico de música ≈0,077 antes del master frente a ≈0,3–0,4 de un impacto, es decir, unos **−12 a −14 dB** respecto a los SFX. Evita saturación con 12 criaturas a 4×.
- **Rendimiento:** techo de **16 voces** para el loop (capas musicales) y una reserva corta de hasta 22 para stingers y fanfarria; las voces se cuentan con `onended`. El planificador se bombea desde el bucle de render y desde un `setTimeout` de 90 ms (sin `setInterval`) con 0,2 s de adelanto. Nada de trabajo de audio por frame.
- **Robustez:** no crea contexto hasta el primer gesto; respeta `AUDIO.enabled` y `AUDIO.simulating`; `visibilitychange` detiene el planificador y baja el bus al ocultar, y reancla el reloj al volver; pausa y 4× no alteran el tempo.
- **API:** `musicStart(theme)`, `musicStop(fade)`, `musicSetIntensity(state)`, `musicDuck(seconds)` y `musicSetVolume(v)`. El volumen (0,8 por defecto) se guarda en `battlemon.musicvol`; no hay control en la UI, se puede ajustar desde consola con `BattleMon.musicSetVolume(0.6)`. Para retocar el tema: `MUSIC_BPM`, `MUSIC_CHORDS`, `MUSIC_MELODY`, `MUSIC_MIX` y `MUSIC_LAYER_TRIM`.

### 8.6 Animación y acabado de sprites

- Sprites de pixel art original a **96×96** con contorno selectivo y 8 frames de idle + parpadeo; se dibujan a 96 px (104 al evolucionar).
- Pasada de **luz global** diagonal (claro arriba-izquierda, oscuro abajo-derecha) y **luz de borde** superior para dar volumen.
- Detalles por especie: vetas de lava, manchas, veteado de hojas, studs del caparazón, musgo y polen.
- **Parpadeo** real: segunda pose con los ojos cerrados generada desde la base (sin parches), con ciclo propio de ~4.4 s.
- **Respiración** sutil (±1.8 %) y bob ya existente al moverse.
- La estética se inspira en el pixel art de RPG de monstruos (silueta clara, ojos grandes, paleta corta), sin copiar diseños de Pokémon. Reproducir sus sprites sería infracción; si se quiere un salto mayor, el siguiente paso es pixel art dibujado a mano píxel a píxel, no assets de terceros.

---

## 9. Estado de implementación

| Sistema | Estado |
|---|---|
| Pantalla de configuración 1–6 vs 1–6 | ✅ |
| Selección de especie/personalidad/nombre | ✅ |
| Arenas predefinidas + aleatoria + semilla | ✅ |
| Suelos, lava, charcos, rocas y muros | ✅ |
| Combate en tiempo real y proyectiles | ✅ |
| Tipos, ventaja/desventaja, suelo | ✅ |
| 4 movimientos base + 5.º de movilidad en algunas especies | ✅ |
| Efectos: quemar, ralentizar, aturdir, curar, defender, empujar | ✅ |
| Remate letal (≤20 % PV, 1,5 %, 1 por equipo) con aviso claro | ✅ |
| IA de 5 estados + histéresis | ✅ |
| Personalidades | ✅ |
| Foco, ayuda y cobertura de aliados | ✅ base |
| Cooperación tanque ↔ aliado (bloqueo, guardia y esconderse) | ✅ implementado; falta pulir equilibrio |
| Sanador Lumín | ✅ implementado |
| Objetos del mapa | ✅ implementado |
| Buff de ataque y protección de aliados | ✅ |
| Recolección de objetos por IA (`recoger`) | ✅ |
| Evolución de criatura (2 bajas / 2 cristales) | ✅ implementado; bonus suavizados para reducir snowball |
| Sonido sintetizado + silencio persistente | ✅ implementado |
| Música de batalla procedural por capas y estados | ✅ implementado (intro/normal/peligro/colapso/victoria) |
| Parpadeo y respiración de sprites | ✅ implementado |
| Registro, pausa, velocidad, resultado | ✅ |
| Guardado local y atajos | ✅ |
| Tema claro/oscuro/auto | ✅ |
| Responsive | ✅ 390/768/1000; cabecera de batalla en dos filas en móvil |
| Balance | 🟢 defaults 331–269 (55.2 % A) en 600 combates; especies 40–61 % en equipos aleatorios; ligero sesgo de lado B (~53 %) |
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
- Balance de composiciones (histórico): los defaults antiguos A (Brasal/Tronzano/Lumín) vs B (Magmón/Salpico/Verdín) daban A 18 / B 12. Se sustituyeron por A Brasal/Salpico/Verdín vs B Tronzano/Lumín/Aqualis, que mide 48/52 en 300 combates.
- 10 combates con guardia y pickups: 27 intercepciones de proyectil, 41 absorciones de guardia, 18 objetos recogidos y 4 evoluciones de ataque. Sin errores.
- 20 combates con evolución de criatura: 14 evoluciones (7 formas distintas), A 10 / B 10, media 20.6 s.
- Banner, aura, corona, nombre con ✦ y tarjeta dorada verificados visualmente.
- Cinemática de evolución verificada: el tiempo de batalla queda congelado, el overlay se muestra 2.6 s, se puede saltar, se encolan dos evoluciones y la partida se reanuda después.
- `BattleMon.simulate` desactiva las cinemáticas para que las pruebas de balance no se detengan.
- Colapso probado forzando el tiempo: activa daño creciente y termina una partida de sanadores en ~12 s desde el colapso.
- Prueba de UI: añadir/quitar criaturas, equipo vacío desactiva el botón, aleatorio repuebla a 3 y el botón vuelve a activarse.
- Sonido: el `AudioContext` queda en `running` tras el primer clic; se dispararon las recetas `start`, `ui`, `hit`, `guard`, `heal`, `buff`, `stun`, `pickup` y `death` en un combate real sin errores de consola. El botón de silencio cambia el icono, actualiza `localStorage` y sobrevive a la recarga.
- Música (2026-11-28): `node --check` del JavaScript extraído sin errores. En Chrome interno, `AudioContext.state === "running"`, bus a 0,4 y señal real medida con un `AnalyserNode` (RMS medio ≈0,010; pico ≈0,077 antes del master; 30/30 ventanas con señal).
- Estados de música verificados forzando las condiciones: `normal → danger` al bajar una criatura al 20 % (suben arpegio, melodía y percusión), `danger → collapse` con `battle.collapse`, y `victory` al mostrar el resultado (loop parado, fanfarria y overlay visible).
- Ducking verificado: 1 → 0,3 → 1 en golpe letal real (`hitWithMove` con letal forzado) y en la cinemática de evolución; al saltar la cinemática el ducking vuelve a 1 y suena el chime.
- Fin y reinicio: al volver a configuración el bus y el bus FX bajan a 0,0001, no quedan voces activas y el temporizador se detiene. La fanfarria programa 36 fuentes FX (con reserva propia, sin que el techo del loop la trunque) y al reiniciar se matan y se vuelve a `intro` sin solaparse.
- Pausa y 4×: la música sigue a 132 BPM, con el temporizador activo; no cambia el tempo ni se duplican voces.
- `visibilitychange` simulado: ocultar baja el bus, para el temporizador y pone `nextTime` a 0; volver lo reancla y recupera el nivel, incluso si el contexto estaba suspendido. Sin errores.
- Silencio persistente: con `🔇` el almacenamiento guarda `0`, la recarga arranca en silencio, sin `AudioContext`, y la música no arranca. Al reactivar se crea el contexto con el gesto, se guarda `1` y vuelve el bus a 0,4. Iniciar combate con el sonido apagado deja el bus a 0 y sin temporizador; al reactivar arranca la música.
- Estrés: sonda de 3 minutos (37 muestras cada 5 s) con la música en marcha y la batalla en pausa: bus a 0,4 y temporizador activos en todas las muestras, 7–14 voces simultáneas, sin crecimiento de nodos activos, heap estable en ~4–5 MB y sin errores de consola. En peligro/colapso el techo de 16 voces del loop se respeta.
- Sprites: las 7 especies generan pose normal y de parpadeo; el laboratorio visual mostró ojos cerrados legibles, luz de borde y detalles por especie. El juego corre sin errores con los sprites a 60/68 px.
- Balance (2026-11-28):
  - 1.200 combates de equipos aleatorios 3v3: A 565 / B 635, especies entre 40.5 % (Salpico) y 60.9 % (Aqualis).
  - Espejo 1.200 combates: B 52.8 %, sesgo de lado residual pequeño.
  - Defaults nuevos (Brasal/Tronzano/Salpico vs Magmón/Verdín/Lumín): 600 combates, A 331 / B 269, media 21.2 s, mediana 18.4 s, máximo 88.6 s.
  - Por arena (300 cada una): bosque 160–140, laguna 167–133, ruinas 177–123, volcán 168–132.
  - Evolución: primer evolucionador gana 92.9 % con los bonus nuevos (antes 98.2 %); sin evolución, llegar antes a 2 bajas gana 84.4 %.
- Sistemas en 12 combates instrumentados: todos terminan; 54 absorciones de guardia, 53 interposiciones, 62 escondites, 29 objetos recogidos y 12 evoluciones. Un espejo de sanadores terminó a los 130 s gracias al colapso.
- Sin errores de consola tras recarga, combate, atajos (Espacio, 1–4, R) y reinicio.

---

## 11. Pendientes inmediatos (orden de trabajo)

1. ~~Terminar el Sanador Lumín~~ ✅.
2. ~~Probar y ajustar la cooperación tanque ↔ aliado~~ ✅ base; queda:
   - Medir impacto real de la guardia en varias composiciones.
   - Detectar y corregir posibles estancamientos en equipos extremos.
3. ~~Implementar objetos del mapa~~ ✅; queda:
   - Ajustar frecuencia/cantidad y valor de los objetos.
   - Verificar que la IA no se obsesiona con un objeto inalcanzable.
4. ~~Rebalancear~~ ✅ base:
   - Defaults equilibrados y repartidos por tipo.
   - Brecha de especies reducida (Salpico/Verdín buffados, Magmón/Aqualis ajustados).
   - Pendiente fino: queda un sesgo de lado B de ~53 % en espejos y Aqualis sigue arriba (60.9 %). Requiere más muestras antes de tocar más números.
5. QA final: consola, rendimiento, responsive, guardado, atajos, partidas largas (furia/colapso).
   - Consola, atajos y partidas largas verificados el 2026-11-28.
   - Pendiente: revisión visual en 390/768 px tras añadir el botón de sonido.
6. Limpiar archivos de prueba (`responsive-test.html`, `responsive-battle-test.html`) cuando ya no se necesiten.
7. Añadir un README breve de uso si se quiere separar de este documento.
8. Sonido: ✅ pack completo de efectos y música de batalla por capas. Pendiente opcional: control de volumen en la UI (la API `musicSetVolume` ya existe) y timbres por tipo de golpe.

---

## 12. Registro de decisiones y cambios

### 2026-11-28 (segunda pasada: sprites 96, movilidad y balance)

- Se integran las **7 criaturas** con sprites 96×96 de 8 frames + parpadeo, generados con Gemini a partir del estilo de Brasal. El juego pasa de 281 KB a ~921 KB por los mapas de píxeles; con **RLE** baja a **426 KB**.
- Se añade un **5.º movimiento de movilidad** a cuatro especies: Salto de brasas (Brasal), Carga volcánica (Magmón), Marea arrasadora (Aqualis) y Lazo de raíces (Verdín), con VFX de estela/impacto.
- La arena se genera con **simetría especular horizontal** (suelo, rocas, muros y peligros) y el orden de actualización alterna por tick. Espejos: 53,4 % B en 1.000 combates (antes 56,1 %). Sesgo residual pequeño.
- **Remate letal:** 1,5 % por golpe con el objetivo al ≤20 % de vida y máximo un remate por equipo. Combates con al menos un remate: 12,3 % (antes 51,5 %).
- **Furia a 32 s y colapso a 55 s.** En 400 combates de los defaults: p50 20,6 s, p90 37,6 s, 18 % llega a furia y 2 % a colapso.
- **Evolución:** +8 % PV, +5 % ATK, +4 % DEF, +2 % VEL y cura del 12 %. Los supervivientes ganan 1 carga cuando cae un aliado. El primer evolucionador gana 31,6 %: la evolución funciona como remontada, no como snowball. `none: 0` (siempre hay al menos una evolución).
- **Nuevos defaults:** A Brasal (astuto), Salpico (cobarde), Verdín (leal) vs B Tronzano, Lumín, Aqualis (leales). 144/156 en 300 combates (48 % A).
- **Especies** (800 aleatorios): Magmón 59,2 %, Aqualis 56,7 %, Brasal 56,6 %, Tronzano 49,2 %, Lumín 44,8 %, Verdín 42,0 %, Salpico 39,4 %.
- **QA:** 6v6 a 4× con las 7 especies: 60,7 fps, pico de 16,9 ms, cero errores de consola; cinemática de evolución con sprite 96 verificada.
- **Espejos de proyectiles AoE resueltos:** Erupción de Magmón pasa a `areaSelf` (radio 140, potencia 22); Llamarada de Brasal y Ola de marea de Aqualis pasan a impacto único (radio 24, Ola a velocidad 500). Espejos: Brasal 53,5 % B, Magmón 50,8 %, Aqualis 47,5 %, Salpico 48 %.
- **Defaults finales:** A Verdín (leal), Brasal (valiente), Aqualis (leal) vs B Magmón, Salpico, Lumín: **191/209 (47,8 % A)** en 400 combates.
- **Especies finales** (800 aleatorios): Magmón 60,9 %, Aqualis 53,4 %, Brasal 50,2 %, Tronzano 49,6 %, Lumín 45,9 %, Verdín 45,8 %, Salpico 43,3 %.
- **Ajuste final:** Magmón 168 PV y Erupción 20; Verdín 148 PV y 16 DEF. Magmón baja de 63 a 60,9 % y Verdín sube de 41,5 a 45,8 %.
- **QA final:** 6v6 a 4×: 60,5 fps, pico de 17 ms; sin errores.
- **Residual conocido:** la brecha de especies queda en ~43-61 %; Magmón sigue arriba y Salpico abajo. Los espejos están en 47,5-53,5 %. Los defaults están en 47,8/52,2.
- **Accesibilidad:** tokens de contraste para tema claro, `meta description`, etiquetas ARIA en pausa/velocidad/sonido/tema, región `aria-live` para pausa, velocidad, furia, colapso, remate, evolución y resultado; `role="log"` en el registro.

### 2026-11-28

- Se añade música de batalla original y procedural con WebAudio: 132 BPM, Re menor, loop de 8 compases y capas de bajo, arpegio, pad, melodía, percusión y extras.
- La música tiene estados (intro, normal, peligro, colapso y victoria), transiciones cuantizadas al compás, ducking en golpe letal y evolución, riser/chime de evolución y fanfarria final en Re mayor.
- Se añade un bus de música con compresor y limitador propios, mezcla unos 12–14 dB por debajo de los SFX, límite de 22 voces y planificador con `currentTime` + 0,2 s de adelanto (rAF + `setTimeout`, sin `setInterval`).
- Se integra el ciclo de vida: arranca en `startBattle`, para en `backToSetup`, cambia de intensidad en el bucle, respeta silencio/simulación y sobrevive a pausa, 4×, evolución, reinicio y pestaña oculta.
- Se añade sonido completo con WebAudio: 13 efectos, compresor, límites anti-saturación y botón de silencio persistente.
- Se añaden parpadeo y respiración a los sprites originales; la inspiración es de estilo pixel art, sin copiar diseños de Pokémon.
- Sprites a 64×64 con luz global, luz de borde y detalles por especie; se dibujan a 60 px (68 evolucionados).
- Rebalanceo medido con más de 4.000 simulaciones:
  - Magmón: 182 PV, 17 ATK, 19 DEF; Erupción 26 y Terremoto 20; Endurecer al 62 %.
  - Aqualis: 176 PV, 19 DEF; Bendición cura 40 (8.5 s) y Caparazón 22.
  - Salpico: 134 PV, 22 ATK, 11 DEF; Dardo 28 (3.2 s) y Salto 4.0 s.
  - Verdín: 144 PV, 19 ATK, 14 DEF; Latigazo 17; Esporas radio 78 y 4.6 s; Raíces 1.5 s.
  - Tronzano: 18 ATK.
- Nuevos equipos por defecto: A Brasal/Tronzano/Salpico vs B Magmón/Verdín/Lumín (55/45 en 600 combates).
- Evolución: bonus reducidos a +12 % PV, +8 % ATK, +7 % DEF, +3 % VEL y cura del 14 %; el primer evolucionador pasa del 98.2 % al 92.9 % de victorias.
- Pruebas de sistemas y de consola sin errores. Todo se mantiene **solo en local**, sin subir a GitHub.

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
- Se publica el proyecto en GitHub: https://github.com/DanielCB096/Game
- Se crea este documento para conservar todas las decisiones.

---

## 13. Cómo ejecutar

Abrir `C:\proyectos\proyectos\Game\index.html` en un navegador moderno. No requiere servidor ni instalación.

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

---

## 14. Bridge LIVE (MVP)

Se construyó `live/` para validar la conexión con TikTok antes de tocar el combate. Es local, no se publicó y el juego sigue funcionando sin él.

### Arquitectura

- **Bridge Node + `ws`** en `127.0.0.1:8787`: HTTP para panel, overlay, juego y salud; WebSocket en `/ws`.
- **Ledger**: usuarios, monedas, `lastSeq`, grants recientes, claves vistas y rachas en `live/data/state.json` (ignorado por git).
- **Tiers deterministas**: T1 Chispa (1), T2 Impulso (10), T3 Mutación (100), T4 Cataclismo (500), T5 Jefe (3000). Sin azar pagado.
- **Deduplicación**: `msgId` o `userId:giftId:groupId:repeatCount`; en rachas se acredita solo el delta de `repeatCount`.
- **Reconexión**: `hello{lastSeq}` → `snapshot` con lo perdido → `ack`. El cliente guarda `lastSeq` en `localStorage`, así recargar no reaplica regalos.
- **Adaptador TikTok**: WebSocket gestionado de Euler Stream (`wss://ws.eulerstream.com`) con la clave gratuita Community; entrega regalos, comentarios, likes, follows y shares en JSON. `tiktok-live-connector` queda como respaldo sin clave, pero su ruta de firma exige plan Business.
- **Seguridad**: solo loopback, `Host` ajeno rechazado (DNS rebinding), `POST` y WebSocket de otro origen rechazados, `ADMIN_TOKEN` opcional.

### Pruebas ejecutadas

- `npm.cmd run smoke`: **19/19** (tiers T1–T5, ranking, duplicado, racha por delta, origen ajeno, `Host` ajeno, snapshot incremental, energía, chat).
- Persistencia: regalo T3, reinicio del bridge y estado intacto (`lastSeq=1`, Nora 100, T3).
- Overlay: recibe grants en vivo, muestra ranking, energía y último regalo; reacciona a “Reiniciar ledger”.
- Reconexión: se mató el bridge con el overlay abierto (punto rojo) y al volver reapareció conectado con el ranking.
- Servido del juego: `/game` responde 200 con 426 274 bytes.
- OBS 32.2.2: escena `Battle Mon LIVE` a 1080×1920, juego recortado, overlay encima y audio del juego capturado.
- Grabación real de 6 s: H.264 1080×1920 a 30 fps, audio AAC; media −28,7 dB y pico −10,2 dB.
- Overlay dentro de OBS: un regalo T4 apareció en vivo, con ranking y último regalo actualizados.
- Bucle del juego: tras el resultado, “Revancha” se pulsa sola y empieza otra batalla.
- Evoluciones: si aparece “¡Evolución!”, el arranque automático pulsa “Saltar” a los 2,5 s; confirmado en OBS.
- Ajuste del overlay a vertical: ranking arriba, juego al centro, último regalo abajo; máx. 6 donantes para no tapar la arena.
- **Regalo real**: Pris Martínez (@prismartinez13) envió una Rosa; el bridge la registró como 1 moneda, T1, seq 1, y el overlay de OBS la mostró en el ranking y en “Último regalo”. La copia repetida del evento se descartó.
- **Nombre en la criatura**: `game-auto` asigna los 6 primeros donantes a las 6 criaturas al empezar la batalla. Verificado en OBS con Pris Martínez: su nombre aparece en las etiquetas y en el registro del combate.
- **Pista de baile**: `dance.html` muestra hasta **3 bailarines** blocky con la foto de perfil de TikTok y el nombre encima; los donantes llevan color de tier y duran 5 minutos, los comentarios 2. Verificado en OBS con el avatar real de Pris Martínez y placeholders “Comenta para entrar”. Está debajo del cartel de donación y encima de la arena.
- **Avatares de Roblox**: con `!rbx usuario`, el bridge resuelve el avatar público y lo muestra en la pista. Probado con el usuario `Roblox`: proxy 200 y avatar visible en OBS. No se ejecuta Roblox ni Roblox Studio; solo se usan thumbnails públicos, con caché, cola y fallback.
- **Likes reales**: 112 likes acumulados en energía durante la prueba.
- **TikTok restringió la visibilidad del LIVE** por Integridad y Autenticidad (título/categoría y contenido no original). Se recomendó terminar, corregir metadatos y apelar; no es un fallo del bridge.

### Capturas de referencia

- Overlay 1272×713 con ranking, leyenda de tiers, energía y último regalo.
- Panel de operador con presets T1–T5, ranking y actividad del bridge.
- Escena OBS 1080×1920 con ranking, arena y último regalo.

### Límites conocidos

- El adaptador usa el plan Community de Euler (25 WebSockets, 1.500 peticiones/día). Para un LIVE normal alcanza; si se agota, hay que esperar o subir de plan.
- Algunos regalos llegan sin `diamondCount`; se usa una tabla por nombre (Rosa 1, Confeti 100, Pistola 500, Universo 3000). Los regalos raros pueden quedar en 0 y descartarse hasta ampliar la tabla.
- TikTok restringió la visibilidad de este LIVE por Integridad y Autenticidad; la apelación y el relanzamiento con título/categoría correctos quedan del lado del creador.
- El overlay no tiene lista negra de nicks ni moderación automática.
- La integración en el juego es la fase siguiente; el plan y los topes están en `live/INTEGRACION.md`.
