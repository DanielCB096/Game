# CONTRAPESO

Puzzle determinista de equilibrio. Tres brazos, nueve anclajes y seis pesos como máximo: cada pieza empuja los tres indicadores a la vez y cada brazo amplifica su propio eje. Hay que dejar los tres números exactamente en el objetivo.

Es un juego original, independiente de Battle Mon y UMBRAL. Todo vive en un único `index.html`: HTML, CSS, JavaScript y canvas 2D, sin dependencias, backend ni recursos externos.

## Cómo jugar

Abre `index.html` en un navegador moderno. También puedes servirlo con cualquier servidor estático:

```powershell
python -m http.server 8125
```

La partida se entiende en tres pasos:

1. **Lee la pieza.** Cada pieza muestra su vector `A / B / C`. Ese vector se suma a los tres indicadores.
2. **Elige el anclaje.** Cada brazo pertenece a un eje: A, B o C. Del borde al núcleo, los anclajes multiplican el componente de su eje por `×1`, `×2` o `×3`.
3. **Equilibra.** Coloca todas las piezas. Quedan anclajes libres. Ganas cuando los tres indicadores coinciden exactamente con el objetivo.

Ejemplo: una pieza con vector `A +2, B -1, C +1` colocada en el anclaje `B ×3` aporta `A +2, B -3, C +1`.

## Controles

| Acción | Ratón / táctil | Teclado |
| --- | --- | --- |
| Seleccionar pieza | Clic o toque en la bandeja | `1`–`6` |
| Colocar pieza | Clic o toque en un anclaje | Flechas + `Enter` |
| Seleccionar pieza colocada | Clic o toque | Flechas |
| Mover pieza | Seleccionar y tocar otro anclaje | Flechas + `Enter` |
| Retirar pieza | Clic derecho o botón «Quitar seleccionada» | `Supr` |
| Deshacer | Botón «Deshacer» | `Z` |
| Reiniciar nivel | Botón «Reiniciar» | `R` |
| Volver al menú | Botón «Menú» | `Esc` |
| Siguiente nivel tras ganar | Botón del resultado | `Espacio` |

En móvil, toca una pieza y después un anclaje. Para retirar una pieza colocada, tócala y usa «Quitar seleccionada».

## Niveles y progreso

- Diez niveles con 4, 5 o 6 piezas.
- El nivel 1 está disponible desde el principio; cada victoria desbloquea el siguiente.
- El menú permite repetir cualquier nivel desbloqueado.
- El mejor resultado se guarda como número de movimientos.
- El progreso y el ajuste de sonido se guardan en `localStorage` con la clave `contrapeso.profile.v1`.
- Los niveles son deterministas: la misma semilla produce siempre las mismas piezas y el mismo objetivo.

## Detalles técnicos

- **Un solo archivo** de aproximadamente 53 KB. Sin build, sin CDN y sin imágenes.
- **Canvas 2D** para la máquina; DOM para menú, indicadores y bandeja.
- **Audio sintetizado** con WebAudio: clics, colocación, movimiento, reinicio y victoria.
- **Generación determinista** con un PRNG `mulberry32` y semillas fijas.
- **Motor puro** de contribuciones (`calcTotals`) separado del dibujo y de la interfaz.
- **Responsive** de 320 px a escritorio ancho, con controles de puntero y táctiles.
- **Tema** de instrumento mecánico de precisión: azul petróleo, líneas finas, ejes cian/ámbar/violeta y anclajes verdes cuando el objetivo coincide.

## Estructura

```
Contrapeso/
├── index.html   # juego completo
├── README.md    # este documento
└── DISENO.md    # concepto, modelo, generación, decisiones y pruebas
```

## Pruebas realizadas

- Los diez niveles tienen una solución construida y se completan desde la interfaz.
- `makeLevel` es determinista: dos llamadas con el mismo índice devuelven exactamente el mismo nivel.
- Colocación, intercambio, retirada, deshacer y reinicio actualizan piezas, movimientos e indicadores de forma coherente.
- Victoria, desbloqueo, mejor marca y persistencia en `localStorage` probados en los diez niveles.
- Interacción probada con clics, eventos de puntero táctiles y teclado (selección, flechas, `Enter`, `Supr`, `Z`, `R`, `Espacio`).
- Sin errores en consola en las pruebas de navegador.
- Revisión visual en 390×844, 1280×800 y escritorio ancho.
