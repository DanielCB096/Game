# Integrar el LIVE en el juego

Esta fase **no toca la simulación**: el bridge decide quién donó y cuánto; el juego solo pone nombre, aspecto y ventajas a criaturas que ya existen. Nada de reglas nuevas dentro de `stepBattle` hasta validar el directo.

## Qué hay hoy

- `bridge.js` es la autoridad: tiers, deduplicación, secuencias y persistencia.
- `live-client.js` entrega `grant`, `snapshot`, `energy` y `event` en orden, y guarda `lastSeq` para no repetir regalos al recargar.
- `index.html` sigue igual: se puede jugar sin bridge y sin red.

## Nivel 1 · donantes con nombre y buffs (sin tocar el combate)

Cada batalla tiene 6 criaturas (3 por equipo). La idea es que los 6 donantes con más monedas ocupen esos lugares.

### Enganche recomendado

Añadir un hook de ciclo de vida, no lógica de combate:

```js
// dentro de startBattle(), después de app.battle = battle;
window.dispatchEvent(new CustomEvent("battlemon:battle", { detail: battle }));
```

Un script aparte (`live/game-live.js`) escucha el evento. Así la simulación no cambia y el juego sigue funcionando si el script no está.

### Alternativa sin tocar nada

`window.BattleMon.app.battle` ya es público. Un `setInterval` de 250 ms detecta cuándo cambia la referencia y aplica nombres. Es aceptable para probar, pero un hook explícito es más limpio.

### Nombres y aspecto

`makeCreature` usa `slot.name` (línea ~2061) y `slot.species`. Basta con que el setup traiga:

```js
{ species: "brasal", personality: "valiente", name: "Ana", donorId: "123" }
```

`makeCreature` ignora `donorId`, pero queda en el snapshot de `app.lastSetup` y permite encontrar la criatura:

```js
const c = battle.creatures.find(x => x.donorId === grant.user.id);
```

**Implementado sin tocar el juego:** `game-auto.html` lee `/state` al empezar cada batalla y asigna los 6 primeros donantes a las 6 criaturas, alternando equipos (`A0`, `B0`, `A1`, `B1`, `A2`, `B2`). El nombre se congela hasta la siguiente batalla y se ve en las etiquetas de la arena, el registro y las tarjetas de equipo. Se desactiva con `?donors=0`.

Si no quieres tocar `makeCreature`, guarda el mapa `donorId → c.uid` en el script y usa el índice del equipo.

### Buffs usando campos que ya existen

| Tier | Efecto | Campos existentes |
|---|---|---|
| T1 Chispa | +12 % PV, +5 % velocidad (8 s) | `maxHp`, `hp`, `baseSpeed` (temporal) |
| T2 Impulso | +15 % ATK, 25 % menos daño (10 s) | `effects.atkup`, `effects.atkupMult`, `effects.defup`, `effects.defupMult` |
| T3 Mutación | +35 % PV, +25 % ATK, tamaño | `maxHp`, `baseMaxHp`, `atk`, `baseAtk`, `radius` (máx. 2 stacks) |
| T4 Cataclismo | revivir una vez | `alive`, `hp`, `aiState` (requiere función aparte) |
| T5 Jefe | PV y ATK altos + equipo +20 % | `maxHp`, `atk` y `effects.atkup` en aliados |

`applyMoveEffect` ya multiplica el daño por `effects.atkupMult` y lo reduce por `effects.defupMult` (líneas ~2217 y ~2230); `updateCreatureEffects` apaga esos buffs solos. No hace falta inventar daño.

Reglas de seguridad para no romper el balance:

- Cap duro: PV ≤ 2,5× el base, ATK ≤ 1,6×, DEF ≤ 1,5×, velocidad ≤ 1,25×.
- Todo buff temporal se apaga al terminar la batalla; nada de acumular entre rondas.
- T3 máximo 2 stacks; T4 una revivición por batalla; T5 una vez cada 15 min por usuario.
- El que más dona no gana solo: los buffs duran segundos y el equipo contrario conserva su IA y su evolución.

### Revivir (T4)

No existe un `reviveCreature` en el juego. El script puede reactivar la criatura:

```js
c.alive = true;
c.hp = Math.round(c.maxHp * 1.5);
c.deadT = 0;
c.aiState = "pelear";
c.reason = "vuelve por Cataclismo";
```

Debe probarse con la cinemática y el marcador; si algo se descuadra, la opción segura es cambiar T4 por “escudo de 3 s + daño en área” y dejar revivir para la fase 2.

## Nivel 2 · continuidad entre rondas

Cuando el Nivel 1 esté probado en directo:

1. **Supervivencia:** el donante conserva criatura, especie y stacks mientras dure el LIVE; si muere, espera la siguiente ronda.
2. **Crecimiento:** cada nuevo grant sube un nivel visual (aura, corona, tamaño) sin pasar los caps.
3. **Corona:** el primer puesto lleva un distintivo en el overlay y en la criatura.
4. **Comentarios y likes:** `!join` mete a un espectador en la cola; los likes llenan una barra de energía que desbloquea un evento de arena para todos (no comprable).
5. **Moderación:** lista negra de nicks, límite de velocidad y un operador que pueda expulsar usuarios desde `/admin`.

## Pruebas antes del directo

1. `npm.cmd run smoke` en verde (19 comprobaciones).
2. Regalo real de 1 moneda → T1 aplicado una sola vez, incluso recargando el juego.
3. Racha de 10 → se acredita el delta, no 10 veces el total.
4. Caída del bridge a mitad de batalla → el juego sigue; al volver, pide solo los grants perdidos.
5. Reinicio del bridge → ranking y `lastSeq` intactos.
6. 6 donantes simultáneos → nombres correctos, sin buffs duplicados.
7. 30 minutos de simulación a 4× → sin errores de consola ni fugas de memoria.

## Nivel 3 · equipos rojo y azul (idea, no implementada)

Una variante para dar más tensión al LIVE sin azar pagado:

- Cada espectador elige equipo con `!rojo` o `!azul` en el chat; si no elige, su primer regalo lo asigna.
- El overlay muestra dos barras de poder y el último regalo indica a qué equipo fue.
- Los tiers dan ventajas temporales a las criaturas de ese equipo, no monedas ni victoria directa.
- Si un equipo supera el 60 % del poder, el otro recibe una remontada determinista (+15 % temporal) para que la partida siga abierta.
- Al terminar, el equipo ganador recibe una celebración visual; sin premios reales ni apuestas.
- Requiere moderación: cambios de equipo limitados, límite por usuario y lista negra.

Orden recomendado: primero validar el LIVE actual, luego barras de equipo en el overlay y, por último, mapear los equipos a `A`/`B` en el juego.

## Lo que no se hará

- Azar pagado, lootboxes o “paga para ganar sí o sí”.
- Premios reales, apuestas o promesas de victoria.
- Leer cookies, escribir en el chat o automatizar la cuenta de TikTok.
- Subir el bridge a un servidor público.
