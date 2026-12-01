# Plantilla del spec de un juego

Especializa `.agents/skills/spec/template.md` para juegos; no la sustituye. Léela antes de usar esta: sus secciones y reglas globales siguen aplicando.

Reglas para rellenarla:

- Copia solo lo que está bajo la línea `--- PLANTILLA ---`.
- Sustituye cada `<…>` por contenido concreto. En el spec final no queda ninguno.
- Las líneas `GUÍA:` son instrucciones: aplícalas y bórralas.
- Los bloques entre `[SI …]` y `[FIN SI]` se incluyen solo si se cumple la condición; las etiquetas se borran.
- Ajusta el texto fijo a las decisiones del usuario: es un punto de partida, no una imposición.
- Una idea por frase. Nombres de archivo, textos y números exactos.
- Los criterios se responden con sí o no.

--- PLANTILLA ---

# SPEC <NN> — Juego <Título> jugable con leaderboard

> **Status:** draft
> **Depends on:** SPEC 05, SPEC 06<, SPEC que aporte la base común>
> **Date:** <YYYY-MM-DD>
> **Objective:** <Una frase: hacer jugable TÍTULO en `/juegos/<id>/jugar` y registrar sus puntuaciones en el leaderboard.>

---

## Por qué existe este spec

GUÍA: dos o tres párrafos. De dónde sale el juego (referencia o diseño propio), qué tiene de particular y qué problemas de integración trae.

---

## Scope

**In:**

- <Entrada nueva `<id>` al final de `GAMES` | La demo `<id>` pasa a ser un juego real.>
- [SI es entrada nueva] Portada CSS `.cover-<id>`. [FIN SI]
- <Jugabilidad: una viñeta por mecánica.>
- <Resolución lógica, aspecto y colores.>
- HUD de React (<datos>) alimentado por el motor.
- Modal "FIN DEL JUEGO" al terminar la partida o al pulsar "FIN".
- Pausa con el botón, con la tecla `P` y automática al ocultar la pestaña o perder el foco.
- <Comportamiento en táctil.>
- En el Detalle, la etiqueta de controles dice `<CONTROLES>`.
- Fila `<id>` / `<TÍTULO>` en la tabla `games` mediante una migración versionada.
- Guardado de la puntuación en Supabase y ranking real en el Detalle y el Salón.
- [SI falta la base común] Base común de juegos: contrato, teclado, registro, canvas y reproductor genéricos, con ASTEROIDS migrado. [FIN SI]
- [SI hay assets] <Assets copiados a `public/games/<id>/`.> [FIN SI]

**Out of scope (para futuros specs):**

- Autenticación y protección contra trampas.
- Cambios en el esquema de la base de datos.
- Estadísticas reales de `best` y `plays`.
- Cambios en los demás juegos.
- Tests automatizados.
- <Mecánicas, controles o assets que quedan fuera.>

---

## Data model

### Catálogo

```ts
// lib/games.ts
<objeto Game completo>
```

### Motor

GUÍA: contrato que usa el juego (tipos de la base común), snapshot inicial, entrada en `meta.ts` y firma de `create<Juego>Game`. Con la base común pendiente, incluye sus tipos.

### Valores de jugabilidad

GUÍA: tabla con todos los números: velocidades, tamaños, puntos, niveles, vidas, tiempos y probabilidades. Al portar, indica de qué archivo salen.

### Base de datos

```sql
insert into public.games (id, title) values ('<id>', '<TÍTULO>');
```

Usa las tablas `games` y `scores` del SPEC 06 sin cambios. Puntuación: <fórmula y rango>.

### Archivos

| Archivo | Contenido |
| ------- | --------- |
| <ruta>  | <Nuevo / Cambia / Se elimina: qué> |

Convenciones:

- <Teclas por `event.code`, textos de interfaz e invariantes aplicables.>

---

## Implementation plan

Antes del paso 1: leer en `node_modules/next/dist/docs/01-app` las guías de Server y Client Components y `02-guides/preserving-ui-state.md`, tal como exige `AGENTS.md`. Aplicar `/frontend-design` según `CLAUDE.md`.

GUÍA: pasos numerados en este orden. Cada uno deja la app funcionando, se puede commitear solo y termina con "Verificación:". Si un paso pide más de 30 a 50 líneas de código, divídelo; el motor siempre son varios. El último paso no es "probar todo": eso son los criterios. Renumera.

[SI falta la base común]

1. **Contrato y teclado.** Mover a `lib/engine/` y actualizar los imports. Verificación: `pnpm exec tsc --noEmit` pasa y ASTEROIDS se juega igual.
2. **HUD y canvas genéricos.** Vidas opcionales y dato extra en `Hud`; `GameCanvas`; `object-fit: contain`. Verificación: ASTEROIDS y la demo se ven igual.
3. **Registro y reproductor.** Crear `meta.ts`, `registry.ts` y `GamePlayer`, usarlos en las páginas y eliminar los componentes de Asteroids. Verificación: ASTEROIDS se juega y guarda como antes; `build` y `lint` pasan.

[FIN SI]

4. **Catálogo.** <Entrada y portada.> Verificación: <…>.
5. **Motor.** <Varios pasos: constantes, entidades, reglas, dibujo y bucle.> Verificación: `tsc` y `pnpm run lint` pasan.
6. **Juego conectado.** Alta en `meta.ts` y `registry.ts`. Verificación: se juega en `/juegos/<id>/jugar` y el HUD refleja la partida.
7. **Pausa, fin y ciclo de vida.** Verificación: salir y volver empieza una partida limpia.
8. **Migración.** Escribir el SQL en `supabase/migrations/`, pedir confirmación, aplicarlo con `apply_migration` y nombrar el archivo con la versión de `list_migrations`. Revisar `get_advisors`. Verificación: existe la fila `<id>` en `games`.
9. **Leaderboard y limpieza.** Guardar una puntuación de prueba desde el modal y borrar después solo las filas de prueba, tras confirmar sus `id`. Verificación: la puntuación aparece en el Detalle y en el Salón antes de borrarla.

---

## Acceptance criteria

**Catálogo**

- [ ] `pnpm run build`, `pnpm run lint` y `pnpm exec tsc --noEmit` terminan sin errores.
- [ ] La Biblioteca muestra <N> tarjetas y `<TÍTULO>` aparece al filtrar por "<CATEGORÍA>".
- [ ] El Home sigue mostrando los mismos 6 juegos que antes.
- [ ] `/juegos/<id>` muestra la ficha con la etiqueta `<CONTROLES>`.

**Jugabilidad**

GUÍA: un criterio por mecánica, control y regla de puntuación, con valores concretos.

- [ ] <…>

**Reproductor**

- [ ] El HUD muestra los mismos datos que la partida.
- [ ] El canvas no dibuja puntuación, vidas, nivel ni "GAME OVER".
- [ ] El botón "PAUSA" y la tecla `P` congelan el juego y muestran "EN PAUSA"; ambos lo reanudan.
- [ ] Cambiar de pestaña o de ventana deja el juego en pausa.
- [ ] Al reanudar, nada salta de posición y ninguna tecla queda pulsada.
- [ ] <Condición de derrota> y "FIN" abren "FIN DEL JUEGO" con la puntuación actual.
- [ ] En el modal se pueden escribir iniciales sin controlar el juego ni pausar.
- [ ] "JUGAR DE NUEVO" reinicia con <valores iniciales>.
- [ ] Las teclas del juego no desplazan la página durante la partida.
- [ ] Tras pulsar un botón del HUD, las teclas del juego no lo vuelven a activar.
- [ ] El canvas se ve sin deformarse con anchos de ventana de 1280 px y 700 px.
- [ ] <Criterio del comportamiento táctil.>
- [ ] Tras salir de la ruta no quedan listeners, bucles ni sonido, y volver empieza una partida limpia.

**Base de datos**

- [ ] `list_migrations` muestra la migración y su SQL coincide con el archivo de `supabase/migrations/`.
- [ ] `games` contiene la fila `<id>` / `<TÍTULO>` y conserva las anteriores.
- [ ] `games` y `scores` siguen con RLS activado y `get_advisors` no reporta errores de seguridad sobre ellas.
- [ ] La migración no cambia el esquema ni los permisos.

**Leaderboard**

- [ ] Guardar crea exactamente una fila con el nombre, la puntuación final y `game_id = '<id>'`.
- [ ] El botón está deshabilitado con el nombre vacío y con 0 puntos.
- [ ] Mientras guarda se ve `GUARDANDO…`, y pulsar repetidamente no crea más filas.
- [ ] Sin conexión aparece el error y, al recuperarla, el mismo botón guarda.
- [ ] "JUGAR DE NUEVO" durante un guardado deja la partida siguiente sin estado de guardado ni error.
- [ ] `/juegos/<id>` muestra como máximo 10 puntuaciones, de mayor a menor, sin recargar el navegador tras guardar.
- [ ] `/salon` muestra la pestaña `<TÍTULO>` con sus puntuaciones, podio y "TU MEJOR MARCA".
- [ ] Las filas de prueba se borran y las puntuaciones anteriores siguen intactas.

**Integración**

- [ ] ASTEROIDS y los demás juegos reales se juegan y guardan como antes.
- [ ] Los juegos demo siguen mostrando la demo sin peticiones de guardado.
- [ ] La consola no muestra errores ni warnings de hydration.
- [ ] `package.json` no suma dependencias.
- [ ] `references/` no tiene cambios hechos por este spec.

---

## Decisions

- **Sí / No:** <cada decisión del usuario y las alternativas descartadas, con su motivo.>
- **Sí:** reutilizar las tablas del SPEC 06 y añadir solo la fila del juego.
- Este spec reemplaza los criterios de specs anteriores que dan por hecho <qué: p. ej. que ASTEROIDS es el único juego real o la única pestaña del Salón>.

---

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| La migración se aplica directamente al proyecto remoto | Revisar el SQL, pedir confirmación y consultar `get_advisors`. |
| Cualquiera puede insertar puntajes falsos con la clave publishable | Aceptado desde el SPEC 06. |
| "Mejor global" de muestra no coincide con el ranking real | Aceptado hasta un spec posterior. |
| [SI falta la base común] El refactor rompe ASTEROIDS | Pasos separados y criterios de regresión. [FIN SI] |
| <Riesgos propios del juego.> | <…> |

---

## What is **not** in this spec

- <Repetición breve de lo excluido.>

Cada uno de esos puntos, si se aborda, va en su propio spec.
