---
name: spec-impl-game
description: Implementa un spec aprobado de un juego nuevo (de /nuevo-juego o game-jam) con el mismo flujo que /spec-impl (valida estado "Aprobado", crea rama, implementa paso a paso con pausas) y, al terminar, lanza en secuencia los agentes skin-designer y luego mobile-porter sobre ese juego.
disable-model-invocation: true
argument-hint: <NN-slug | specs/game-jam/<game-id>/spec.md>
allowed-tools: Read, Glob, Grep, Edit, Write, Agent, AskUserQuestion, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(git add:*), Bash(git commit:*), Bash(git show:*), Bash(cat:*), Bash(ls:*)
---

# /spec-impl-game — Implementador de specs de juegos + skins + táctil

Igual que `/spec-impl`, pensado para specs de **juegos nuevos**. Al terminar la implementación lanza, **uno después del otro (nunca en paralelo)**, los agentes `skin-designer` y `mobile-porter` sobre el juego implementado.

## Contexto de sesión

Estado del repositorio:
!`git status --short`

Rama actual:
!`git branch --show-current`

Specs disponibles:
!`ls specs/ 2>/dev/null || echo "La carpeta specs/ no existe"`

Specs de game jam:
!`ls specs/game-jam/ 2>/dev/null || echo "No hay specs de game jam"`

Configuración del workflow:
!`cat specs/.spec-config.yml 2>/dev/null || echo "Sin archivo de config — valores por defecto: AutoCreateBranch: true, AutoCommitSteps: false"`

---

## Instrucciones

Sigue estas cinco fases en orden estricto. **No avances a la siguiente fase si la anterior no terminó correctamente.** Responde en español.

---

### Fase 1 — Identificar el spec

El argumento recibido es: `$ARGUMENTS`

Si `$ARGUMENTS` está vacío:

- Lista los specs disponibles (ya los tienes arriba, incluidos los de `specs/game-jam/`).
- Pide al usuario el nombre exacto del spec. Detente y espera. No continúes.

Si `$ARGUMENTS` tiene valor:

- Busca el archivo. Puede venir como nombre completo (`08-juego-arkanoid`), solo el número (`08`), solo el slug (`juego-arkanoid`) o la ruta completa de un spec de game jam (`specs/game-jam/<game-id>/spec.md`, o solo `<game-id>` si existe esa carpeta).
- Si no lo encuentras, muestra los specs disponibles y pide que corrija el nombre.
- Si lo encuentras, continúa a la Fase 2.

---

### Fase 2 — Validar el estado del spec

Lee el spec con Read o `cat`. Busca la línea de estado cerca del inicio (`**Status:**` / `**Estado:**` o equivalente en cualquier idioma); localízala por posición y por la máquina de estados, no por la etiqueta exacta.

**Regla absoluta:** solo continúas si el estado **significa "Aprobado"** (`Approved`, `Aprobado`, `Aprovado`, `Approuvé`, `Genehmigt`, `Approvato`…). Cualquier otro (Borrador/Draft, En revisión, Implementado, Obsoleto, valor no reconocido o línea no encontrada) = **detente** y muestra el mensaje de error. Si dudas de si un valor significa "aprobado", **no asumas**: pregunta.

**Mensaje de error estándar:**

```
❌ No puedo implementar este spec.

Estado actual: [ESTADO ENCONTRADO]
Solo trabajo con specs cuyo estado significa "Aprobado".

Para continuar tienes dos opciones:
  1. Si el spec está listo, ábrelo y cambia el estado a "Aprobado" a mano.
     Ese cambio lo hace la persona, no el agente.
  2. Si aún necesita trabajo, usa /spec [nombre] para retomarlo.
```

No ofrezcas alternativas ni sugieras "puedo empezar igualmente". El bloqueo es intencional.

**Extrae también el `<game-id>`** del juego (el id con el que se registrará en `games`, `lib/games.ts`, `lib/engine/meta.ts` y `lib/engine/registry.ts`; suele estar en el título, la sección de catálogo o el nombre de la carpeta/archivo). Guárdalo para la Fase 5. Si el spec no define uno claro, pregunta al usuario antes de seguir.

---

### Fase 3 — Crear la rama git y cambiar a ella

0. **Revisa primero el árbol de trabajo.** Si `git status --short` **no** está vacío (ignora el propio spec si es un archivo sin seguimiento que pertenece a esta tarea, pero menciónalo), detente, muestra los cambios pendientes y pregunta:

   ```
   ⚠️ Hay cambios sin commitear en el árbol de trabajo.
   Cambiar de rama los arrastraría. ¿Qué quieres hacer?
     1. Haz commit o stash tú mismo y vuelve a ejecutar el comando  (recomendado)
     2. Continuar igualmente — los cambios viajan a la nueva rama
   ```

   Espera la respuesta. **No hagas stash ni commit por el usuario** salvo que lo pida. Si está limpio, pasa al paso 1 sin mencionarlo.

1. Nombre de la rama:
   - Spec numerado `NN-slug.md` → `spec-NN-slug` (ej. `08-juego-arkanoid.md` → `spec-08-juego-arkanoid`).
   - Spec de game jam (sin `NN`) → `spec-game-jam-<game-id>`.

2. Lee `AutoCreateBranch` de la configuración (ausente o no reconocido → `true`; solo un `false` explícito lo desactiva).

   **`true`:** procede sin preguntar.
   - Si la rama **no existe**: `git checkout -b <rama>`.
   - Si **ya existe**: es un trabajo que se retoma. Cambia a ella, lee `git log --oneline`, di qué pasos parecen hechos (los commits `spec-NN-step-MM` marcan los terminados) y propón desde qué paso retomar. Espera confirmación antes de implementar nada.
   - Confirma que el cambio de rama funcionó antes de seguir.

   **`false`:** pregunta antes de tocar git: `AutoCreateBranch es false. ¿Crear y cambiar a la rama <rama>? [s/N]`. Si responde que no, **no crees ninguna rama**, avisa que se implementará en la rama actual y pide confirmación explícita. **Ojo:** la Fase 5 se niega a correr en `main`.

3. Confirma al usuario:

   ```
   ✅ Listo para implementar.

   Spec:    <ruta del spec>
   Rama:    <rama>  (activa)
   Estado:  Aprobado   (← el valor real encontrado)
   Juego:   <game-id>
   Después: skin-designer → mobile-porter (en secuencia)
   ```

4. **Aún no implementes.** Muestra el resumen del spec: **objetivo**, **alcance**, **plan de implementación** (pasos numerados) y **criterios de aceptación**. Localiza las secciones por significado, no por título exacto.

---

### Fase 4 — Implementar paso a paso

Tras mostrar el resumen, di:

```
Voy a implementar el spec siguiendo exactamente el plan de implementación.
Haré una pausa tras cada paso para que revises el diff.
Cada paso se commiteará como spec-NN-step-MM.   (← solo si AutoCommitSteps es true)
Al terminar el último paso lanzaré skin-designer y después mobile-porter para <game-id>.

¿Empezamos con el Paso 1?
```

Espera confirmación explícita. Sin ella no empieces. Una vez confirmada, aplica estas reglas durante toda la implementación:

**El commit lo controla `AutoCommitSteps`** (ausente o no reconocido → `false`; solo un `true` explícito lo activa).

- **`false` (por defecto) — nunca hagas commit automático.** Escribes el código y muestras el diff; commitear es decisión del usuario.
- **`true` — commit de cada paso al terminarlo**, antes de pausar:
  - Añade solo los archivos de este paso: `git add -- <archivo> …`. Nunca `git add -A` ni `git add .`.
  - Mensaje exacto `spec-NN-step-MM` (ambos con dos dígitos), nada más. En specs de game jam usa `spec-game-jam-<game-id>-step-MM`.
  - Si el usuario pide ajustes al revisar, aplícalos y fúndelos en el mismo commit (`git add -- <archivos>` + `git commit --amend --no-edit`); solo enmienda el commit del paso en revisión.
  - Si el commit falla (p. ej. un hook), detente y muestra el error. Nunca uses `--no-verify`. Nunca hagas push.

**Una regla sobre todas:** implementa lo que dice el spec. Si algo te parece mejorable, menciónalo como observación pero implementa lo acordado. Los cambios al spec van en el spec, no al código por sorpresa.

**Ritmo de trabajo:**

- Implementa un paso del plan.
- Si `AutoCommitSteps` es `true`, haz el commit como se indicó.
- Muestra un resumen de archivos tocados y qué hiciste (y, si commiteaste, `Commiteado como <mensaje> (<hash corto>)`).
- Di: `Paso N completado. ¿Revisas el diff y me dices si continúo con el Paso N+1?`
- Espera confirmación antes de seguir.

**Si encuentras una ambigüedad** que el spec no resuelve: detente, descríbela exactamente, presenta dos o tres opciones concretas y espera la decisión. No improvises.

**Si el usuario pide algo fuera del alcance del spec:** recuérdaselo, sugiere anotarlo para el siguiente spec y no lo implementes en esta rama.

**Al terminar el último paso (y su revisión)** pasa directamente a la Fase 5, sin pedir otra confirmación.

---

### Fase 5 — Agentes post-implementación (en secuencia)

La implementación del spec ya terminó. Ahora lanzas los dos agentes **uno después del otro, en primer plano**: cada llamada a `Agent` va en su propio turno y esperas su resultado antes de lanzar la siguiente. **Nunca** los lances en el mismo mensaje ni con `run_in_background`.

**5.0 Precondiciones** (si alguna falla, avisa y no lances ningún agente):

- Todos los pasos del plan están implementados.
- La rama actual **no** es `main` (`git branch --show-current`): los agentes se niegan a trabajar en `main`.
- El `<game-id>` existe en `lib/engine/registry.ts` y `lib/engine/meta.ts` (compruébalo con Grep). Si el spec es solo de un juego aún sin cablear, dilo.

**5.1 skin-designer** — llama a `Agent` con `subagent_type: "skin-designer"` y este prompt (un solo juego):

```
Configura los skins clasico, neon y retro del juego "<game-id>". Solo ese juego.
La rama actual ya es <rama>; no hagas commits.
```

Espera el resultado. Continúa solo si terminó bien: `pnpm lint` y `pnpm build` en verde y `skins: true` en `meta.ts` para `<game-id>`. Si falló, quedó bloqueado o pide una decisión: **detente**, muestra lo que reportó y **no lances `mobile-porter`**.

**5.2 mobile-porter** — solo tras el éxito de 5.1, llama a `Agent` con `subagent_type: "mobile-porter"` y este prompt:

```
Porta a táctil el juego "<game-id>". Solo ese juego.
La rama actual ya es <rama>; no hagas commits.
```

Espera el resultado. Si reporta que una acción no cabe en los seis huecos del mando y propone un spec, transmítelo tal cual.

**5.3 Cierre** — muestra un resumen:

```
✅ Spec implementado y agentes ejecutados.

Implementación:  todos los pasos del plan
skin-designer:   <resultado, archivos tocados, estado en references/games-with-skin.md>
mobile-porter:   <resultado, archivos tocados, estado en references/mobile-porting.md>

Siguiente paso: verifica los criterios de aceptación del spec uno a uno.
Si todos pasan, cambia el estado del spec a "Implementado" y haz el commit
final antes de fusionar esta rama.
```

Ni este skill ni los agentes hacen commit (salvo los commits por paso si `AutoCommitSteps` es `true`). Los cambios de skins y táctil los hacen únicamente los agentes; no los repitas ni los retoques tú.

---

## Resumen del comportamiento esperado

```
/spec-impl-game 08-juego-arkanoid   (o specs/game-jam/frogger/spec.md)

  Fase 1  →  Localiza el spec
  Fase 2  →  Estado "Aprobado" → ✅ continúa (si no: ❌ error estándar y se detiene)
             Extrae el <game-id>
  Fase 3  →  Crea/cambia a la rama, muestra objetivo, alcance, plan y criterios
  Fase 4  →  Implementa paso a paso con pausas
  Fase 5  →  skin-designer (espera) → mobile-porter (espera) → resumen final
```
