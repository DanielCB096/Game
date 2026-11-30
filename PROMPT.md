# Simulador de combate de criaturas (arena en vivo)

Crea un juego web de una sola página (HTML, CSS y JavaScript en un solo archivo, sin dependencias externas) con canvas 2D en tiempo real. Es un simulador de combate entre dos equipos de criaturas, controladas 100% por IA. El jugador no controla nada durante el combate: arma los equipos antes de empezar y luego observa.

1. Flujo

Pantalla de configuración: el jugador arma el Equipo A y el Equipo B, de tamaño variable (1 a 6 criaturas por equipo, supuesto). Para cada criatura elige tipo, personalidad y nombre. Puede elegir también la arena o dejar una al azar.
Pantalla de combate: simulación en tiempo real hasta que un equipo queda sin criaturas en pie.
Pantalla final con el resultado y un botón para volver a configurar o repetir.

2. Tipos y ventajas

Tres tipos: Fuego, Agua y Planta. Fuego > Planta > Agua > Fuego.
Ataque con ventaja: daño ×2. Con desventaja: ×0.5. Neutro: ×1. (supuesto: se pueden añadir más tipos después.)
Cada criatura tiene vida, energía y velocidad (supuesto: también ataque y defensa).

3. Movimientos

Cada criatura tiene 4 movimientos con potencia, costo de energía, alcance, enfriamiento y un efecto opcional.
Efectos de estado:
Quemar: daño con el tiempo.
Ralentizar: reduce la velocidad temporalmente.
Aturdir o paralizar: la criatura pierde unos instantes de acción.
Curar o aumentar defensa: sobre sí misma o sobre un aliado.
Empujar o alejar: desplaza al objetivo.
Todo golpe tiene un 1% de probabilidad de ser letal e instantáneo, sin importar la vida del objetivo. Debe notarse claramente en pantalla y en el registro.

4. Arenas

Suelos de distintos tipos: la criatura del mismo tipo que el suelo gana un bono (por ejemplo ×1.3 de daño o velocidad). Los suelos de tipo contrario pueden penalizar. Las arenas pueden mezclar tipos.
Obstáculos: rocas y muros que bloquean el paso y sirven de cobertura.
Peligros: lava (daño continuo) y charcos (ralentizan o dañan).
Opción para generar una arena aleatoria y arenas predefinidas.

5. IA de decisión (lo más importante)
Cada criatura reevalúa su decisión varias veces por segundo. Estados posibles: pelear, huir, recuperarse, pedir ayuda, reposicionarse.

Factores de la decisión:

Su vida y energía.
Ventaja de tipo contra los rivales cercanos.
Suelo en que está parado y suelo disponible alrededor.
Número de aliados y enemigos cercanos.
Peligros y obstáculos del entorno.
Personalidad, que modifica los umbrales:
Valiente: casi nunca huye.
Cobarde: huye ante cualquier desventaja.
Astuto: busca terreno favorable antes de pelear y elige objetivos con ventaja de tipo.
Usar histéresis: la criatura no cambia de estado por pequeñas variaciones, para evitar que dude constantemente.

Comportamientos extra:

Coordinación: rodear a un enemigo, concentrar ataques en un mismo objetivo y cubrir a aliados débiles.
Uso del terreno y obstáculos: esconderse tras rocas, evitar lava y atraer al rival a suelos que lo perjudiquen.
Pedir ayuda o retirarse: una criatura herida avisa a sus aliados y se retira a un punto seguro (por ejemplo, detrás de su equipo o un suelo favorable) para recuperarse. Los aliados pueden reaccionar cubriéndola.

6. Observación

Sobre cada criatura se muestra su razonamiento actual en texto corto, por ejemplo: "huyo: poca vida y desventaja de tipo", "busco suelo de Agua", "pido ayuda".
Barras de vida y energía, e iconos para los efectos activos.
(supuesto) Un registro de eventos y un control de pausa y velocidad son opcionales; priorizar el razonamiento en pantalla.

7. Calidad

Código claro, con la IA de decisión separada del renderizado para poder ajustarla fácilmente.
Valores de balance (umbrales, daños, tiempos) agrupados en una sola sección de constantes.
Funciona en escritorio y se adapta a pantallas pequeñas. Colores definidos con variables para que funcione en modo claro y oscuro.

---

## Decisiones de diseño

Todas las decisiones posteriores, fórmulas, sistemas implementados, pruebas y pendientes viven en:

- [`DISENO.md`](DISENO.md)

Resumen de lo acordado: Battle Mon; pixel art original (sin copiar Pokémon); movimiento continuo; arena fija; registro + pausa + velocidad; equipos libres de 1 a 6; guardado local y atajos; combate sin límite duro con furia/colapso anti-estancamiento; cooperación tanque ↔ aliado; rol Sanador (Lumín); objetos de mapa que evolucionan ataques o mejoran estadísticas; evolución de criatura con cinemática que pausa el combate; modo torneo de 3 rondas con equipo persistente y recompensas; laboratorio de balance con simulaciones masivas y winrate; cuarto tipo Eléctrico con Chispín, Voltán y arena Tormenta; especies Pira, Nimbo y Zarza; sprites evolucionados únicos con transición; eventos vivos de arena; animaciones de ataque y efectos de área para curar/proteger a varios aliados o golpear varios enemigos; semillas, replays y enlaces compartibles.
