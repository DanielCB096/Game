# CONTRAPESO — diseño y estado

## 1. Origen

El tercer juego se diseñó en una consulta real a ChatGPT, pidiendo un concepto original que no fuera otro autobattler, otro juego de sigilo ni un clon de Pokémon, Into the Breach, Slay the Spire, Vampire Survivors o Wordle. ChatGPT propuso seis ideas:

1. CONTRAPESO
2. ÚLTIMO ECO
3. ADUANA CERO
4. CIUDAD DE UN MINUTO
5. PUNTO CIEGO
6. DEUDA DE TIEMPO

La recomendación fue **CONTRAPESO**: una máquina de tres ejes donde cada pieza empuja los tres indicadores y el brazo elegido amplifica uno de ellos. Puntuación de la propuesta: originalidad 5, claridad 4, profundidad 5, facilidad técnica 4 y rejugabilidad 5.

La versión construida conserva la idea central y la convierte en un puzzle de colocación determinista, no en una simulación física.

## 2. Pilares

- **Se entiende en diez segundos.** Una pieza, un vector, tres anclajes por brazo, tres objetivos.
- **La información está a la vista.** Vectores, factores, objetivo y diferencia actual siempre visibles.
- **Es un puzzle, no una rifa.** El objetivo se calcula a partir de una solución válida y todos los niveles tienen solución.
- **Experimentar no cuesta.** Deshacer, reiniciar y recolocar son gratis; solo se registra el número de movimientos.
- **Sesiones cortas.** Diez niveles, 4–6 piezas y una duración objetivo de 5–15 minutos.
- **Instrumento, no tablero genérico.** Estética de mecanismo de precisión, arte y sonido generados por código.

## 3. Modelo formal

Cada pieza `i` tiene un vector entero:

```
v_i = (a_i, b_i, c_i),  con a_i, b_i, c_i ∈ [-3, 3]
```

Cada anclaje `s` pertenece a un eje `α(s) ∈ {A, B, C}` y tiene un factor `m_s ∈ {1, 2, 3}`.

Si la pieza `i` ocupa el anclaje `s`, su contribución al eje `x` es:

```
contribución(x, i, s) = v_i[x] * (x == α(s) ? m_s : 1)
```

El indicador del eje `x` es la suma de todas las contribuciones:

```
T_x = Σ contribución(x, i, s_i)
```

La victoria exige dos condiciones:

1. Están colocadas todas las piezas del nivel.
2. `T_A == target_A`, `T_B == target_B` y `T_C == target_C`.

No hay tolerancia: el objetivo es exacto. Esto hace que el estado sea legible —la interfaz muestra `actual / objetivo` y la diferencia— y evita la ambigüedad de «casi equilibrado».

## 4. Tablero

- Tres brazos separados 120°: A arriba, B abajo-derecha, C abajo-izquierda.
- Tres anclajes por brazo, sobre radios `0.44`, `0.67` y `0.90` del tablero.
- Del núcleo hacia fuera, los factores son `×3`, `×2` y `×1`.
- Nueve anclajes en total; los niveles usan entre 4 y 6. Los anclajes sobrantes quedan vacíos.
- El núcleo muestra las letras A/B/C y el color de cada eje.

Con seis piezas y nueve anclajes, el espacio de colocaciones es `9P6 = 60.480`. Con cuatro piezas es `9P4 = 3.024` y con cinco `9P5 = 15.120`. No se requiere fuerza bruta: el jugador puede razonar con los tres indicadores, pero el espacio es lo bastante amplio para que la solución no sea evidente.

## 5. Generación de niveles

`makeLevel(index)` es una función pura y determinista:

1. Semilla: `SEED_OVERRIDES[index]` o `0xC0FFEE ^ ((index + 1) * 7919)`.
2. PRNG `mulberry32`.
3. Cantidad de piezas: `[4, 4, 5, 5, 5, 6, 6, 6, 6, 6]`.
4. Rango de componentes: `±2` en los niveles 1–3, `±3` desde el 4.
5. Vectores distintos y no nulos, con rechazo limitado.
6. Se eligen tantos anclajes como piezas, se barajan las piezas y se asigna una a cada anclaje.
7. El objetivo es la suma de esa asignación. Por construcción, el nivel siempre tiene al menos una solución.
8. El rango visual de cada indicador es `max(8, |objetivo| + 6)` para que la aguja y la marca del objetivo no queden pegadas al borde.

Las semillas de los niveles 9 y 10 están fijadas a mano para cerrar la curva: el 9 es más permisivo y el 10 es el más exigente.

### Soluciones por nivel

Conteo exhaustivo de asignaciones distintas que producen exactamente el objetivo:

| Nivel | Piezas | Objetivo | Soluciones |
| --- | --- | --- | --- |
| 1 | 4 | `2, -5, 1` | 4 |
| 2 | 4 | `-3, 10, -1` | 86 |
| 3 | 5 | `5, -8, -2` | 158 |
| 4 | 5 | `11, 2, -1` | 46 |
| 5 | 5 | `-7, -8, 1` | 44 |
| 6 | 6 | `5, -3, -9` | 48 |
| 7 | 6 | `5, 4, 1` | 408 |
| 8 | 6 | `-3, 4, 8` | 21 |
| 9 | 6 | `1, 5, -2` | 83 |
| 10 | 6 | `4, -7, -10` | 10 |

El número de soluciones no es la única medida de dificultad: también importan la magnitud del objetivo, los signos y cuánto se cancela entre piezas. Aun así, sirve para evitar que el último nivel sea el más fácil.

## 6. Decisiones de interfaz

- **Vectores visibles en la bandeja.** El jugador no tiene que memorizar nada.
- **Factor visible en cada anclaje.** `×1`, `×2`, `×3` aparece incluso con la pieza colocada.
- **Anillo de color por brazo.** El eje y el factor se relacionan de un vistazo.
- **Previsualización al pasar el ratón.** La pieza fantasma y el panel «Máquina» muestran el aporte efectivo en ese anclaje.
- **Indicadores con aguja, objetivo y diferencia.** `actual / objetivo` y `±n` en el mismo lugar.
- **Deshacer y reiniciar.** Permiten probar sin castigo.
- **Contador de movimientos y mejor marca.** Progresión ligera; el mínimo teórico es una colocación por pieza.
- **Sin temporizador.** El juego es de lectura y deducción, no de reflejos.
- **Persistencia en `localStorage`.** Niveles desbloqueados, mejores marcas, último nivel y sonido.
- **Paleta separada.** Ejes en cian, ámbar y violeta; piezas en coral, verde, rosa, marfil, naranja y acero para no confundir la identidad de una pieza con un eje.
- **Controles completos.** Ratón, táctil y teclado; el foco de teclado se dibuja con un anillo discontinuo.

## 7. Estado implementado

Vertical slice completo y jugable:

- Menú con progreso, tira de diez niveles, mejor total, sonido y reglas.
- Tablero canvas con tres brazos, nueve anclajes, núcleo, retícula, animaciones y previsualización.
- Cuatro a seis piezas por nivel, con formas, colores y vectores.
- Motor de contribuciones, objetivos, rangos y condición de victoria.
- Selección desde bandeja, colocación, intercambio, retirada, deshacer y reinicio.
- Contador de movimientos, mejor marca, desbloqueo y persistencia.
- Panel de indicadores, panel de piezas, panel de máquina y diálogo de resultado.
- Audio sintetizado con WebAudio y conmutador persistente.
- Diseño responsive para móvil, tableta y escritorio.
- Teclado: `1`–`6`, flechas, `Enter`, `Supr`, `Z`, `R`, `Esc` y `Espacio` en el resultado.

## 8. Pruebas

### Motor

- `makeLevel(i)` produce niveles deterministas: dos llamadas con el mismo índice son idénticas.
- Cada nivel tiene tantas piezas como declara y una asignación de solución con todas ellas.
- `calcTotals(level, level.solution)` coincide exactamente con `level.target` en los diez niveles.
- Los vectores no son todos cero y no se repiten en la práctica.
- Los anclajes son nueve y los factores son `×1`, `×2`, `×3` por brazo.
- Conteo exhaustivo de soluciones para los diez niveles (tabla anterior).

### Interacción

- Los diez niveles se completan desde la interfaz con la solución construida.
- La victoria muestra el diálogo, registra la mejor marca y desbloquea el siguiente nivel.
- «Siguiente nivel», «Repetir» y «Menú» funcionan; en el nivel 10 se oculta «Siguiente».
- Colocar, mover, intercambiar, retirar, deshacer y reiniciar dejan el estado coherente.
- Los clics y los eventos de puntero táctiles colocan en el anclaje correcto.
- El teclado permite seleccionar, enfocar con flechas, colocar con `Enter`, retirar con `Supr`, deshacer con `Z` y reiniciar con `R`.
- `Espacio` avanza al siguiente nivel cuando el diálogo de victoria está abierto.
- La persistencia sobrevive a una recarga y el sonido se conserva.
- Sin errores en consola durante las pruebas.

### Presentación

- Revisión visual en 390×844 (móvil), 1280×800 (escritorio) y pantallas anchas.
- Sin desbordamiento horizontal en móvil.
- El tablero se mantiene cuadrado y legible; la bandeja y los indicadores se reordenan en una columna.

## 9. Lo que no se construye todavía

Para no convertir el prototipo en un proyecto inacabado:

- Física realista o simulación de momentos.
- Campaña, personajes, diálogos o narrativa.
- Inventario, árbol de habilidades, tienda o metaprogresión.
- Multijugador, backend, cuentas o rankings online.
- Generación procedural en tiempo de ejecución: los niveles son fijos y deterministas.
- Editor de niveles.
- Desafíos diarios, logros o analytics.

## 10. Futuro posible

- Modo diario con una semilla distinta por fecha.
- Pista que revele el anclaje correcto de una pieza, con penalización de movimientos.
- Niveles con anclajes bloqueados o multiplicadores especiales.
- Modo contrarreloj opcional para quien quiera otra lectura del mismo puzzle.
- Opciones de accesibilidad: reducir movimiento, alto contraste y textos más grandes.
- Editor de niveles que exporte una semilla y un objetivo verificable.
- Una capa de sonido ambiental discreta, siempre generada por código.
