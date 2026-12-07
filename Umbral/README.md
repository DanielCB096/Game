# UMBRAL

Prototipo vertical de **infiltración táctica por turnos** en un solo `index.html`: canvas 2D, HTML/CSS/JS, sin dependencias, sin assets externos y con arte generado por código.

La instalación, los guardias, las cámaras y el terminal se generan a partir de una semilla. El jugador no configura un equipo: **entra, se mueve y asume las consecuencias**. Hay tres contratos, progresión persistente y un tutorial interactivo.

## Abrir

Abre `index.html` en un navegador moderno. No requiere instalación.

Para servirlo por HTTP y evitar problemas de almacenamiento o recarga:

```powershell
cd C:\proyectos\Umbral
python -m http.server 8124
```

Y entra en `http://127.0.0.1:8124/index.html`.

## Cómo se juega

1. Elige un contrato o pulsa **Tutorial** si es tu primera partida.
2. Escribe una semilla o pulsa el dado.
3. Pulsa **Comenzar contrato**.
4. Llega al terminal **DATOS** y pulsa **F** para copiar la información.
5. Llega a la salida **SALIDA** y pulsa **F** para extraerte.
6. No dejes que la detección llegue al 100%.

### Controles

| Acción | Teclado | Móvil |
|---|---|---|
| Mover | WASD / flechas | Cruce de botones |
| Esperar | Espacio | Esperar |
| Agacharse | Shift | Agacharse |
| Interactuar | F | Interactuar |
| Distractor | Q / clic en celda | Distractor |
| EMP | E | EMP |
| Música on/off | M | ♪ / × |
| Reiniciar | R | Reintentar |
| Menú | Esc | Menú |

## Mecánicas principales

- Mapa procedural de 23 × 15 con habitaciones, pasillos, terminal y extracción.
- **Guardias variados:** patrulla, centinela estático que escanea y perro rápido con mejor oído.
- **Tres contratos:** oficina, centro de datos y torre de seguridad, con más guardias, cámaras y detección según dificultad.
- **Perfil persistente:** créditos, contratos completados, mejores turnos y mejoras de herramientas en `localStorage`.
- **Tutorial interactivo:** pasos de movimiento, sigilo, distractor, datos y extracción.
- Una o dos cámaras rotatorias según el contrato.
- Detección progresiva; si llega a 100, terminas detectado.
- Ruido de pasos: caminar hace más ruido que agacharse.
- Distractor: lanza ruido a distancia para desviar guardias.
- EMP: apaga las cámaras durante 3 turnos.
- Arte de personajes dibujado por código: infiltrador encapuchado con visor, guardias con chaleco, linterna y visor, cámara con lente y LED, terminal y plataforma de extracción.
- Música ambiental procedural con WebAudio: drone, pad, bajo y arpegios sintetizados; se activa con el primer clic y se puede apagar con **M** o el botón ♪.
- Semilla reproducible: misma semilla → misma instalación y mismos guardias.
- Sin combate, sin backend, sin assets.

## Contratos y progresión

| Contrato | Guardias | Cámaras | Recompensa base |
|---|---|---:|---:|
| Oficina administrativa | 1 guardia + 1 centinela | 1 | 12 créditos |
| Centro de datos | 1 guardia + 1 perro + 1 centinela | 1 | 22 créditos |
| Torre de seguridad | 1 centinela + 1 perro + 1 guardia | 2 | 36 créditos |

- El contrato siguiente se desbloquea al completar el anterior.
- Los créditos se guardan y se gastan en mejoras permanentes:
  - **+1 distractor** desde 20 créditos.
  - **+1 EMP** desde 28 créditos.
- El resultado muestra turnos, veces visto, semilla y créditos ganados.

## Estado

Esto es la **fase 2 inicial**: vertical slice + contratos, progresión, tutorial y variedad de guardias. Todavía no incluye replays, editor de niveles, mapas de mayor tamaño ni una tienda de mejoras más profunda.

## Documentación

- [`DISENO.md`](DISENO.md): reglas, generación, IA, arquitectura, pruebas y pendientes.
