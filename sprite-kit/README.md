# Kit de sprite · Brasal 64×64

Un solo archivo, sin dependencias: **`brasal.html`**. Ábrelo en el navegador o pásalo tal cual a otra IA. Contiene el generador, la paleta, el render con sel-out, la animación y el mapa exportable.

## Cómo usarlo

1. Abre `brasal.html` (doble clic o súbelo a cualquier servidor estático).
2. Edita `build(phase, blink)` o `PALETTE` dentro del `<script>`.
3. Recarga y compara a **tamaño real (64 px)**, no solo ampliado.
4. El panel derecho muestra el mapa de 64×64 en JSON y un botón para copiarlo.

## Reglas de arte que debe respetar la otra IA

- **Ojos GBA:** iris ámbar grande, pupila oscura, blanco solo en la esquina exterior-inferior y un píxel de brillo arriba-izquierda. Nada de círculo blanco completo.
- **Pose 3/4:** ojo y pie izquierdos adelantados (más grandes), derecho atrás (más pequeño), brazo derecho al frente. La llama va separada del cuerpo.
- **Sel-out:** contorno cálido (`#7a2a0e`) en los bordes iluminados y casi negro (`#1f0a04`) en los de sombra. Nunca un contorno uniforme.
- **Sombras con hue-shift:** rojo/púrpura oscuro, no simplemente menos brillo. Luces hacia amarillo cálido.
- **Sin dithering, sin píxeles huérfanos, sin pillow shading:** sombras en bloques limpios, sin anillos alrededor de todo el borde.
- **Sin assets de terceros:** todo se dibuja con el mapa de píxeles y la paleta.

## Estado actual

- 64×64, paleta de 17 colores.
- Dos fotogramas de llama (190 ms) y uno de parpadeo (4,2 s).
- Pies separados con tres dedos y garras de 1 píxel.
- Fuego en tres tonos, sin chispas sueltas.
- Contorno selectivo y luz manual; sin degradados globales.

## Criterios para aceptar una mejora

1. A 64 px se distingue cabeza, brazo, piernas y llama sin ampliar.
2. Si se rellena la silueta de negro, sigue siendo legible.
3. No hay píxeles aislados de 1×1 que no sean ojos, garras o brillos intencionados.
4. La cara no parece asustada: el iris domina y el blanco es mínimo.
5. El contorno cambia de tono entre luz y sombra.
6. La animación no cambia la silueta de forma brusca.

## Archivos relacionados en el proyecto

- `../index.html`: juego completo (aún usa los sprites procedurales; este kit es el rediseño).
- `../sprite-lab.html`: laboratorio de pruebas generado desde este kit.
- `../DISENO.md`: decisiones y estado del proyecto.

> Todo el arte de este kit es original. No se usan sprites, modelos ni melodías de Pokémon u otras franquicias.
