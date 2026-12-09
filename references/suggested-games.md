# Juegos sugeridos

> Registro mantenido por el agente `game-planner` (`.claude/agents/game-planner.md`). Recoge los juegos de Arcade Vault y cada juego que el agente propone, con su estado, para no repetir sugerencias.

## Resumen

| Id | Juego | Categoría | Color | Estado | Fecha | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| asteroids | ASTEROIDS | SHOOTER | cyan | implementado | — | `specs/05-juego-asteroids.md` |
| tetris | TETRIS | PUZZLE | magenta | implementado | — | `specs/07-juego-tetris.md` |
| arkanoid | ARKANOID | ARCADE | yellow | implementado | — | `specs/08-juego-arkanoid.md` |
| rastro | RASTRO | VERSUS | green | sugerido | 2026-12-07 | — |
| orbita | ÓRBITA | ARCADE | green | sugerido | 2026-12-07 | — |
| empuje | EMPUJE | VERSUS | green | sugerido | 2026-12-07 | — |
| disco-neon | DISCO NEÓN | VERSUS | cyan | sugerido | 2026-12-07 | — |
| pigmento | PIGMENTO | VERSUS | magenta | sugerido | 2026-12-07 | — |
| ricochet | RICOCHET | VERSUS | yellow | sugerido | 2026-12-07 | — |
| espectro | ESPECTRO | VERSUS | cyan | sugerido | 2026-12-07 | — |
| circuito | CIRCUITO | PUZZLE | green | sugerido | 2026-12-07 | — |
| eco | ECO | PUZZLE | cyan | sugerido | 2026-12-07 | — |
| prisma | PRISMA | PUZZLE | magenta | sugerido | 2026-12-07 | — |
| cifra | CIFRA | PUZZLE | yellow | sugerido | 2026-12-07 | — |
| desvio | DESVÍO | ARCADE | green | sugerido | 2026-12-07 | — |
| inversion | INVERSIÓN | ARCADE | green | sugerido | 2026-12-07 | — |
| descenso | DESCENSO | ARCADE | yellow | sugerido | 2026-12-07 | — |
| chispa | CHISPA | ARCADE | cyan | sugerido | 2026-12-07 | — |
| pulso | PULSO | ARCADE | magenta | sugerido | 2026-12-07 | — |
| tunel | TÚNEL | ARCADE | yellow | sugerido | 2026-12-07 | — |
| enjambre | ENJAMBRE | SHOOTER | green | sugerido | 2026-12-07 | — |
| baluarte | BALUARTE | SHOOTER | yellow | sugerido | 2026-12-07 | — |
| voltio | VOLTIO | ARCADE | green | spec | 2026-12-07 | `specs/game-jam/voltio/spec.md` |
| sonar | SONAR | SHOOTER | cyan | sugerido | 2026-12-07 | — |
| perimetro | PERÍMETRO | ARCADE | magenta | sugerido | 2026-12-07 | — |

Estados: `sugerido` → `elegido` → `spec` → `implementado`, o `descartado`.

## Huecos del catálogo

- **Categoría `VERSUS`:** sin ningún juego.
- **Color `green`:** sin usar.
- Mecánicas cubiertas: disparos con inercia (ASTEROIDS), encaje de piezas (TETRIS), rebote de bola con pala (ARKANOID).
- Mecánicas sin cubrir: duelo contra rivales de la CPU, control de un solo botón, física de gravedad/órbitas, movimiento en rejilla con estela.
- Todos los juegos actuales usan teclado (ARKANOID también ratón); ninguno es jugable en táctil.
- Revisado: 2026-12-07 (VOLTIO con spec en borrador).

## Ya en la plataforma

### asteroids — ASTEROIDS

- **Categoría / color:** SHOOTER / cyan.
- **Mecánica:** nave en un espacio sin bordes (lo que sale por un lado vuelve por el otro); parte los asteroides en fragmentos más pequeños; power-up de triple disparo.
- **Puntuación / niveles / vidas:** puntos por asteroide; nivel tras nivel; 3 vidas.
- **Origen:** portado desde `references/started-games/02-asteroids`.
- **Historial:**
  - implementado — `specs/05-juego-asteroids.md` (juego) y `specs/06-juegos-y-leaderboard.md` (leaderboard).

### tetris — TETRIS

- **Categoría / color:** PUZZLE / magenta.
- **Mecánica:** pozo de 10 × 20; mover, girar y soltar piezas para completar líneas; cuatro de golpe valen más. Entre las piezas clásicas se cuela una "tuerca" con hueco central.
- **Puntuación / niveles / vidas:** puntos por líneas; sube de nivel cada 10 líneas y la caída se acelera; sin vidas.
- **Origen:** portado desde `references/started-games/03-tetris`.
- **Historial:**
  - implementado — `specs/07-juego-tetris.md`.

### arkanoid — ARKANOID

- **Categoría / color:** ARCADE / yellow.
- **Mecánica:** pala controlada con ratón o flechas; la bola rompe bloques.
- **Puntuación / niveles / vidas:** 10 puntos por bloque; 5 niveles que aceleran la bola; 3 vidas.
- **Origen:** portado desde `references/started-games/04-arkanoid`.
- **Historial:**
  - implementado — `specs/08-juego-arkanoid.md`.

## Sugerencias

### rastro — RASTRO

- **Categoría / color:** VERSUS / green.
- **Mecánica:** duelo en rejilla contra motos de la CPU. Todas avanzan sin parar y dejan una estela sólida; choca contra un muro o una estela y pierdes la ronda. Ganas la ronda cuando todos los rivales se estrellan. Cada nivel suma velocidad, una IA más lista y, a partir del nivel 3, un segundo rival. Turbo limitado con barra de energía.
- **Controles:** flechas (o WASD) para girar 90°; `Space` turbo; `P` pausa. Táctil: necesita teclado (`needsKeyboard: true`).
- **Puntuación / niveles / vidas:** puntos por cada celda recorrida (× nivel) más un bono por ronda ganada (1000 × nivel) y por ganar sin usar turbo. `level` = ronda/nivel; `lives` = 3 (se pierde una por ronda perdida); `extra` = `RIVALES` vivos.
- **Por qué encaja:** estrena la categoría `VERSUS` y el color `green`; partidas de 2–6 min con fin claro; motor en rejilla sencillo y estética neón natural (estelas brillantes sobre fondo negro).
- **Riesgos / esfuerzo:** M. La IA de los rivales (mirar hacia delante y medir espacio libre con flood-fill) es la parte delicada: debe ser justa y escalar por nivel. Lógica por pasos de rejilla con acumulador de tiempo para respetar la pausa. Cuidar que las flechas no desplacen la página y que no se pueda girar 180° en un mismo paso.
- **Historial:**
  - 2026-12-07 — sugerido (recomendado).

### orbita — ÓRBITA

- **Categoría / color:** ARCADE / green.
- **Mecánica:** juego de un solo botón con gravedad. La sonda gira alrededor de un planeta; al pulsar se suelta en la tangente y debe caer en el campo gravitatorio de otro planeta. Recoge cristales en el trayecto; salir de pantalla o chocar con un planeta cuesta una vida. El nivel avanza al recoger todos los cristales; cada nivel añade planetas móviles y basura orbital.
- **Controles:** `Space` para soltarse; `P` pausa. Táctil: podría jugarse con un toque, pero de entrada `needsKeyboard: true` (decidirlo en el spec).
- **Puntuación / niveles / vidas:** 100 por cristal, bono por saltos encadenados sin dar una vuelta completa y por nivel limpio. `level` = nivel; `lives` = 3; `extra` = `CADENA`.
- **Por qué encaja:** mecánica nueva en el catálogo (física de órbitas, un botón), partidas cortas, muy vistosa en neón.
- **Riesgos / esfuerzo:** M–L. Ajustar la física para que sea legible y justa (integración por delta limitado, captura por radio de influencia) y diseñar niveles a mano lleva más iteración que RASTRO. No llena `VERSUS`.
- **Historial:**
  - 2026-12-07 — sugerido.

### empuje — EMPUJE

- **Categoría / color:** VERSUS / green.
- **Mecánica:** Discos con inercia en una plataforma circular que se encoge; expulsa a 1–3 rivales de la CPU.
- **Controles:** Flechas/WASD, `Space` embestida. `P` pausa.
- **Puntuación:** Expulsiones × nivel, bono por ronda.
- **Esfuerzo / encaje:** S–M · 4.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### disco-neon — DISCO NEÓN

- **Categoría / color:** VERSUS / cyan.
- **Mecánica:** Hockey de aire contra la CPU; cada nivel es un partido a 7 goles.
- **Controles:** Flechas/WASD. `P` pausa.
- **Puntuación:** Goles × nivel, bono por partido.
- **Esfuerzo / encaje:** S · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### pigmento — PIGMENTO

- **Categoría / color:** VERSUS / magenta.
- **Mecánica:** Rondas de 60 s pintando casillas contra la CPU; gana quien cubra más.
- **Controles:** Flechas/WASD. `P` pausa.
- **Puntuación:** Casillas propias × nivel y margen.
- **Esfuerzo / encaje:** M · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### ricochet — RICOCHET

- **Categoría / color:** VERSUS / yellow.
- **Mecánica:** Duelo de tanques en arenas con muros y balas que rebotan.
- **Controles:** Flechas, `Space` dispara. `P` pausa.
- **Puntuación:** Bajas × nivel, bono por rebote.
- **Esfuerzo / encaje:** M · 3.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### espectro — ESPECTRO

- **Categoría / color:** VERSUS / cyan.
- **Mecánica:** Vueltas contrarreloj contra fantasmas de la CPU y el tuyo propio.
- **Controles:** Flechas. `P` pausa.
- **Puntuación:** Tiempo ahorrado y récord de vuelta.
- **Esfuerzo / encaje:** M–L · 3.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### circuito — CIRCUITO

- **Categoría / color:** PUZZLE / green.
- **Mecánica:** Gira casillas de cable para llevar energía a todos los terminales antes de que acabe el tiempo.
- **Controles:** Flechas, `Space` gira. `P` pausa.
- **Puntuación:** Casillas con energía y tiempo sobrante.
- **Esfuerzo / encaje:** M · 4.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### eco — ECO

- **Categoría / color:** PUZZLE / cyan.
- **Mecánica:** Memoriza y repite secuencias en un panel 3×3, con rondas espejo.
- **Controles:** `QWE/ASD/ZXC`. `P` pausa.
- **Puntuación:** Longitud × nivel por paso.
- **Esfuerzo / encaje:** S · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### prisma — PRISMA

- **Categoría / color:** PUZZLE / magenta.
- **Mecánica:** Coloca espejos y divisores para que un láser toque todas las dianas.
- **Controles:** Flechas, `Space`, `X`. `P` pausa.
- **Puntuación:** Dianas, piezas sin usar y tiempo.
- **Esfuerzo / encaje:** M–L · 3.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### cifra — CIFRA

- **Categoría / color:** PUZZLE / yellow.
- **Mecánica:** Deduce códigos de 4 símbolos con un reloj global.
- **Controles:** `1`–`6`, `Backspace`, `Enter`. `P` pausa.
- **Puntuación:** Códigos × nivel e intentos sobrantes.
- **Esfuerzo / encaje:** S · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### desvio — DESVÍO

- **Categoría / color:** ARCADE / green.
- **Mecánica:** Cambia agujas para que cada vagoneta llegue a la estación de su color.
- **Controles:** `1`–`9`. `P` pausa.
- **Puntuación:** Entregas con multiplicador por cadena.
- **Esfuerzo / encaje:** M · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### inversion — INVERSIÓN

- **Categoría / color:** ARCADE / green.
- **Mecánica:** Corredor automático; cada pulsación invierte la gravedad.
- **Controles:** `Space` (apto para un toque). `P` pausa.
- **Puntuación:** Distancia y orbes.
- **Esfuerzo / encaje:** S · 4.6/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### descenso — DESCENSO

- **Categoría / color:** ARCADE / yellow.
- **Mecánica:** Aterriza un módulo con inercia y combustible limitado.
- **Controles:** Flechas, `Space` empuje. `P` pausa.
- **Puntuación:** Plataforma × suavidad y combustible.
- **Esfuerzo / encaje:** M · 4.3/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### chispa — CHISPA

- **Categoría / color:** ARCADE / cyan.
- **Mecánica:** Sobrevive a láseres y peligros anunciados mientras recoges células.
- **Controles:** Flechas/WASD, `Shift` dash. `P` pausa.
- **Puntuación:** Tiempo, células y casi-impactos.
- **Esfuerzo / encaje:** S–M · 4.2/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### pulso — PULSO

- **Categoría / color:** ARCADE / magenta.
- **Mecánica:** Ritmo en 4 carriles con sonido sintetizado.
- **Controles:** `D F J K`. `P` pausa.
- **Puntuación:** Precisión × combo.
- **Esfuerzo / encaje:** M · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### tunel — TÚNEL

- **Categoría / color:** ARCADE / yellow.
- **Mecánica:** Carrera pseudo-3D girando por las paredes de un túnel.
- **Controles:** Flechas, `Space` turbo. `P` pausa.
- **Puntuación:** Distancia × velocidad.
- **Esfuerzo / encaje:** M–L · 3.8/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### enjambre — ENJAMBRE

- **Categoría / color:** SHOOTER / green.
- **Mecánica:** Arena con movimiento y disparo independientes contra oleadas que se dividen.
- **Controles:** WASD mueve, flechas disparan. `P` pausa.
- **Puntuación:** Bajas × multiplicador.
- **Esfuerzo / encaje:** M · 4.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### baluarte — BALUARTE

- **Categoría / color:** SHOOTER / yellow.
- **Mecánica:** Defiende un núcleo con torreta giratoria y escudo que devuelve proyectiles.
- **Controles:** Flechas, `Space`, `Shift`. `P` pausa.
- **Puntuación:** Bajas y devoluciones.
- **Esfuerzo / encaje:** S · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### voltio — VOLTIO

- **Categoría / color:** ARCADE / green.
- **Mecánica:** Laberinto-circuito: recoge cargas y frena a los cazadores con fusibles (muros temporales).
- **Controles:** Flechas/WASD, `Space` fusible. `P` pausa.
- **Puntuación:** Cargas, placa limpia y fusibles sin usar.
- **Esfuerzo / encaje:** M · 4.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).
  - 2026-12-07 — spec en borrador escrito por `game-jam`.

### sonar — SONAR

- **Categoría / color:** SHOOTER / cyan.
- **Mecánica:** Arena a oscuras; los enemigos solo se ven tras un pulso que también los atrae.
- **Controles:** WASD, flechas, `Space` pulso. `P` pausa.
- **Puntuación:** Bajas, bono sin revelar.
- **Esfuerzo / encaje:** M · 3.5/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).

### perimetro — PERÍMETRO

- **Categoría / color:** ARCADE / magenta.
- **Mecánica:** Anillo que se encoge; recoge celdas para ampliarlo y esquiva drones.
- **Controles:** Flechas/WASD, `Shift` esquive. `P` pausa.
- **Puntuación:** Tiempo y celdas en cadena.
- **Esfuerzo / encaje:** S · 4/5.
- **Historial:**
  - 2026-12-07 — sugerido (ronda de 20).
