# Juegos implementados

Juegos registrados en la tabla `public.games` de Supabase (consultada el 2026-12-07). Todos están también en `lib/games.ts` y `lib/engine/meta.ts`, por lo que son jugables y tienen leaderboard.

| # | ID (`games.id`) | Título | Categoría | Spec | Código | Partidas guardadas | Récord en BD |
|---|-----------------|--------|-----------|------|--------|-------------------:|-------------:|
| 1 | `asteroids` | ASTEROIDS | SHOOTER | `specs/05-juego-asteroids.md` | `lib/asteroids/` | 3 | 4 280 |
| 2 | `tetris` | TETRIS | PUZZLE | `specs/07-juego-tetris.md` | `lib/tetris/` | 1 | 2 256 |
| 3 | `arkanoid` | ARKANOID | ARCADE | `specs/08-juego-arkanoid.md` | `lib/arkanoid/` | 2 | 690 |

## Descripciones

### ASTEROIDS
Parte las rocas y sobrevive al campo de asteroides. Tu nave deriva en un espacio sin bordes: lo que sale por un lado vuelve por el otro. Parte cada asteroide en fragmentos más pequeños, atrapa el triple disparo y aguanta nivel tras nivel con solo tres vidas.

### TETRIS
Encaja piezas, limpia líneas y esquiva la tuerca. Las piezas caen en un pozo de 10 por 20; cuatro líneas de golpe valen mucho más. Cada 10 líneas sube el nivel y la caída se acelera. Entre las piezas clásicas se cuela una tuerca con un hueco en el centro.

### ARKANOID
Devuelve la bola y rompe todos los bloques. Mueve la pala con el ratón o las flechas para que la bola no caiga. Cada bloque roto vale 10 puntos y cada uno de los 5 niveles acelera la bola. Tienes tres vidas para limpiarlos todos.
