# SPEC 10 — Registro, inicio de sesión y autenticación con cuentas reales

> **Status:** approved
> **Depends on:** SPEC 01, SPEC 04, SPEC 06
> **Date:** 2026-12-14
> **Objective:** Sustituir el login simulado de `localStorage` por cuentas reales de Supabase Auth (email y contraseña, Google y GitHub) con nombre de jugador único, recuperación de contraseña y puntuaciones ligadas a la cuenta.

---

## Por qué existe este spec

Hoy `/auth` es una maqueta (SPEC 01): `lib/session.ts` guarda `{ name }` en `localStorage` (`av_user`), la contraseña y el correo se ignoran, y los botones de Google y GitHub no hacen nada. Cualquiera puede puntuar con el nombre de otro, así que el Salón de la Fama no identifica a nadie.

`lib/supabase/server.ts` ya deja anotado que el refresco de sesión con `proxy.ts` llega "en el spec de autenticación": es este.

Este spec agrupa email, OAuth y recuperación en uno solo por decisión del usuario, aunque la recomendación era partirlo en dos (ver Decisions).

---

## Scope

**In:**

- Registro con nombre de jugador, correo y contraseña en `/auth` (pestaña `CREAR CUENTA`).
- Inicio de sesión con correo y contraseña (pestaña `INICIAR SESIÓN`).
- Confirmación de correo obligatoria, con ruta `/auth/callback`.
- Inicio de sesión con Google y GitHub (los dos botones que ya pinta `/auth`).
- Pantalla `/auth/nombre` para elegir el nombre de jugador tras el primer login social.
- Recuperar contraseña: `/auth/recuperar` (pedir el enlace) y `/auth/nueva-contrasena` (fijar la nueva).
- Cierre de sesión real desde el navbar.
- Sustituir `lib/session.ts` por `lib/auth/session.ts` (Supabase Auth). `useSession()` mantiene la forma de uso actual para navbar, reproductor y Salón.
- `proxy.ts` que refresca la sesión de Supabase en cada petición.
- Tabla `profiles` (nombre de jugador único) y columna `scores.user_id`.
- Reglas de base de datos que ligan la puntuación a la cuenta y reservan los nombres registrados.
- Con sesión, el nombre en el modal de fin de partida es el del perfil y no se puede editar.
- Sin sesión (invitado), se puede seguir guardando puntuaciones con nombre libre, salvo nombres reservados.
- Regenerar `lib/supabase/database.types.ts`.
- Actualizar `CLAUDE.md` (sección de login y de Supabase).

**Out of scope (para futuros specs):**

- Cambiar nombre de jugador, correo o contraseña desde una página de cuenta.
- Página de perfil, avatar o estadísticas por jugador.
- Eliminar la cuenta.
- Reclamar puntuaciones antiguas de invitado (las filas actuales quedan con `user_id` nulo).
- Migrar o recordar el nombre guardado en `av_user`: quien lo tenga queda como invitado.
- Magic link, SMS, MFA y otros proveedores OAuth.
- Rutas protegidas por rol y panel de administración.
- Correos con plantilla propia o dominio de envío propio (se usan los de Supabase).
- Cambios en el contacto de `/about` (Resend sigue igual).
- Tests automatizados.

---

## Data model

### Supabase: migración `supabase/migrations/20261214000000_auth_profiles.sql`

```sql
-- Un perfil por cuenta. `username` se guarda ya en mayúsculas.
create table public.profiles (
   id         uuid primary key references auth.users (id) on delete cascade,
   username   text not null unique check (username ~ '^[A-Z0-9_]{3,10}$'),
   created_at timestamptz not null default now()
);

alter table public.scores
   add column user_id uuid references auth.users (id) on delete set null;
```

Permisos y RLS (mismo patrón que `20261128045634_games_scores.sql`: `revoke all` y dar solo lo necesario):

| Tabla      | Operación       | Quién                                                                   | Condición                                          |
| ---------- | --------------- | ----------------------------------------------------------------------- | -------------------------------------------------- |
| `profiles` | select          | `anon`, `authenticated`                                                 | `true` (los nombres ya son públicos en el ranking) |
| `profiles` | insert          | `authenticated`, solo `(id, username)`                                  | `id = auth.uid()`                                  |
| `profiles` | update / delete | nadie                                                                   | el nombre no se cambia en este spec                |
| `scores`   | insert          | `anon`, `authenticated`, ahora `(game_id, player_name, score, user_id)` | `user_id is null or user_id = auth.uid()`          |

La política "Cualquiera puede guardar una puntuación" de SPEC 06 se sustituye por la de la última fila.

Funciones y triggers (`security definer`, `set search_path = ''`):

| Nombre                 | Cuándo                           | Qué hace                                                                                                                                                                                                                        |
| ---------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `handle_new_user`      | `after insert on auth.users`     | Si `raw_user_meta_data ->> 'player_name'` existe, crea el perfil con ese nombre en mayúsculas (el registro por email lo envía). Si no existe (login social), no crea nada. Un nombre inválido o repetido hace fallar el alta.   |
| `check_score_identity` | `before insert on public.scores` | Con `user_id`: exige que exista su perfil y **sobrescribe** `player_name` con `profiles.username`. Sin `user_id`: si `upper(btrim(player_name))` coincide con algún `profiles.username`, lanza la excepción `nombre_reservado`. |

Si el perfil no existe para un `user_id`, la excepción es `perfil_requerido`.

Los datos que ya están en `scores` no se tocan: quedan con `user_id` nulo. Un registro nuevo puede elegir un nombre que ya aparece en puntuaciones antiguas de invitado.

### Tipos de la app

```ts
// lib/types.ts
export type SessionUser = { id: string; name: string }; // name = profiles.username (3–10, A–Z 0–9 _)
```

```ts
// lib/auth/session.ts — solo cliente
export type AuthStatus = 'loading' | 'guest' | 'needs-name' | 'user';

export function useAuth(): { status: AuthStatus; user: SessionUser | null };
export function useSession(): SessionUser | null; // `user` solo con status 'user'; si no, null
export async function signOut(): Promise<void>;
```

- `loading`: la sesión de Supabase aún no se ha leído (el servidor y el primer render).
- `guest`: sin sesión.
- `needs-name`: hay sesión pero no hay fila en `profiles` (login social sin terminar el paso del nombre).
- `user`: sesión y perfil.
- El estado se mantiene con un store de módulo y `useSyncExternalStore`, alimentado por `supabase.auth.onAuthStateChange` más una lectura de `profiles` por `id`. Es el mismo patrón que `lib/session.ts`.

```ts
// lib/auth/rules.ts — mismos límites que las restricciones de la base
export const USERNAME_RE = /^[A-Z0-9_]{3,10}$/;
export const PASSWORD_MIN = 8;
export function normalizeUsername(raw: string): string; // trim + mayúsculas
export function validateUsername(name: string): string | null; // mensaje en español o null
export function validatePassword(pass: string): string | null;
export function validateEmail(email: string): string | null;
```

### Puntuaciones

```ts
// lib/scores/queries.ts
export type SaveScoreResult =
   | { ok: true; data: null }
   | { ok: false; reason: 'name-reserved' | 'error' };

export async function saveScore(
   client: Client,
   input: { gameId: string; name: string; score: number; userId?: string },
): Promise<SaveScoreResult>;
```

- Con `userId` se envía `user_id`; el nombre que viaja da igual porque la base lo sobrescribe.
- `reason: 'name-reserved'` se devuelve cuando el mensaje del error contiene `nombre_reservado`. Cualquier otro fallo es `'error'`. La función sigue sin lanzar nunca.
- `getBestMark` y el resto de consultas no cambian: el nombre único hace que buscar por nombre equivalga a buscar por cuenta.

### Configuración de Supabase Auth (panel, no se versiona)

- Proveedor Email: **Confirm email** activado, longitud mínima de contraseña 8.
- URL Configuration: `Site URL` = origen de la app; `Redirect URLs` incluye `http://localhost:3000/auth/callback` y el origen de producción cuando exista.
- Proveedores Google y GitHub activados con su `Client ID` y `Client Secret`. Los secretos viven solo en el panel de Supabase: no entran en `.env` ni en el repo.
- No hay variables de entorno nuevas. Las URL de retorno se calculan con `window.location.origin`.

### Rutas

| Ruta                     | Tipo          | Sin sesión                              | Sesión sin perfil | Sesión con perfil |
| ------------------------ | ------------- | --------------------------------------- | ----------------- | ----------------- |
| `/auth`                  | página        | muestra                                 | → `/auth/nombre`  | → `/`             |
| `/auth/callback`         | Route Handler | → `/auth?error=enlace` si no hay `code` | —                 | —                 |
| `/auth/nombre`           | página        | → `/auth`                               | muestra           | → `/`             |
| `/auth/recuperar`        | página        | muestra                                 | muestra           | muestra           |
| `/auth/nueva-contrasena` | página        | → `/auth`                               | muestra           | muestra           |

Las redirecciones de página se hacen en el cliente con `useAuth()`: el `proxy.ts` solo refresca la sesión y no consulta `profiles` (evita una consulta a la base por petición).

`GET /auth/callback?code=…&next=…`:

1. `exchangeCodeForSession(code)`. Si falla → `/auth?error=enlace`.
2. Si la cuenta no tiene perfil → `/auth/nombre`.
3. Si lo tiene → `next` si es una ruta interna (empieza por `/` y no por `//`); si no, `/`.

Lo usan la confirmación de correo, los dos proveedores OAuth y el enlace de recuperación (`next=/auth/nueva-contrasena`).

---

## UX

Las pantallas nuevas reutilizan `.av-auth-wrap` / `.auth-card` y el lenguaje arcade/CRT de `/auth`, y se diseñan con `/frontend-design`.

### `/auth`

- Pestañas `INICIAR SESIÓN` y `CREAR CUENTA`, como hoy.
- **Iniciar sesión:** `Correo electrónico`, `Contraseña`, botón `ENTRAR AL VAULT` y enlace `¿Olvidaste tu contraseña?` a `/auth/recuperar`.
- **Crear cuenta:** `Nombre de jugador` (se convierte a mayúsculas al escribir; ayuda `3–10 · A–Z 0–9 _`), `Correo electrónico`, `Contraseña` (ayuda `mínimo 8 caracteres`) y botón `CREAR Y JUGAR`.
- Tras registrarse sin error, el formulario se sustituye por el panel `REVISA TU CORREO` con el correo usado y un botón para volver a `INICIAR SESIÓN`.
- Antes de enviar el registro se comprueba que el nombre no existe en `profiles`.
- Botones `GOOGLE` y `GITHUB`: inician OAuth con `redirectTo = <origen>/auth/callback`.
- `JUGAR COMO INVITADO` navega a `/` sin tocar nada. Solo lo ve quien no tiene sesión, porque con sesión `/auth` redirige.
- Mientras una petición está en curso, los botones se deshabilitan.
- Los errores salen en línea, con `role="alert"`, y en español:

| Situación                          | Mensaje                                                                                                                      |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Datos con formato inválido         | El mensaje de `validate*` junto al campo                                                                                     |
| Nombre de jugador ya existe        | `Ese nombre de jugador ya está en uso.`                                                                                      |
| Credenciales incorrectas           | `Correo o contraseña incorrectos.`                                                                                           |
| Correo sin confirmar               | `Confirma tu correo antes de entrar. Revisa tu bandeja.`                                                                     |
| Correo ya registrado               | Se muestra el mismo panel `REVISA TU CORREO` (Supabase no lo revela)                                                         |
| Límite de intentos o de correos    | `Demasiados intentos. Espera unos minutos.`                                                                                  |
| Fallo de red o desconocido         | `No se pudo completar la operación. Inténtalo de nuevo.`                                                                     |
| `?error=enlace` (callback fallido) | `El enlace no es válido, caducó o se abrió en otro dispositivo. Si acabas de confirmar tu correo, ya puedes iniciar sesión.` |

### `/auth/nombre`

- Un solo campo `Nombre de jugador` con las mismas reglas y la misma comprobación de existencia, botón `CONFIRMAR NOMBRE`.
- Inserta la fila en `profiles` con `id = auth.uid()` y redirige a `/`.
- Un nombre repetido (carrera entre dos envíos) vuelve a mostrar `Ese nombre de jugador ya está en uso.`

### `/auth/recuperar` y `/auth/nueva-contrasena`

- `/auth/recuperar`: campo `Correo electrónico` y botón `ENVIAR ENLACE`. Siempre responde `Si el correo está registrado, recibirás un enlace para elegir una contraseña nueva.`, exista o no la cuenta.
- `/auth/nueva-contrasena`: `Nueva contraseña` y `Repetir contraseña` (mínimo 8, deben coincidir), botón `GUARDAR CONTRASEÑA`. Al terminar redirige a `/`.

### Navbar

- Con status `user`: se muestra `{name}` (texto, ya no es un botón) y un botón `SALIR` que ejecuta `signOut()`.
- Con status `needs-name`: enlace `ELEGIR NOMBRE` a `/auth/nombre`.
- Con status `guest`: enlace `Iniciar Sesión` a `/auth`, como hoy.
- Con status `loading`: no se pinta nada en ese hueco.
- Panel móvil: con status `user` se muestran el nombre y `Cerrar sesión` en lugar del enlace `Cuenta`.

### Reproductor y modal de fin de partida

- Con status `user`, `GamePlayer` usa `user.name`, envía `userId` en `saveScore` y pasa `nameLocked` al `GameOverModal`, que muestra el campo en solo lectura.
- Con cualquier otro status, funciona como hoy (nombre libre, `INVITADO` por defecto).
- Si `saveScore` devuelve `reason: 'name-reserved'`, el modal muestra `Ese nombre pertenece a un jugador registrado. Elige otro.` y deja reintentar. El resto de fallos muestran el error genérico actual.

---

## Implementation plan

Antes de escribir código de Next.js (`proxy.ts`, Route Handlers, redirecciones), leer la guía correspondiente en `node_modules/next/dist/docs/` (regla de `AGENTS.md`).

1. **Migración de base de datos.** Crear `20261214000000_auth_profiles.sql` con `profiles`, `scores.user_id`, permisos, políticas, `handle_new_user` y `check_score_identity`; aplicarla al proyecto y regenerar `lib/supabase/database.types.ts`. Verificación: `pnpm build` pasa; con SQL, un insert de invitado con nombre libre funciona, uno con nombre de un perfil de prueba falla con `nombre_reservado`, y uno con `user_id` de ese perfil guarda `player_name` = su `username`; se borran los datos de prueba.
2. **Configurar Supabase Auth para email.** En el panel: Confirm email, contraseña mínima 8, Site URL y Redirect URLs. Verificación: la lista de la sección "Configuración de Supabase Auth" está cumplida para el proveedor Email y las URL.
3. **Capa de autenticación.** Crear `lib/auth/rules.ts`, `lib/auth/session.ts`, `proxy.ts` (refresco de sesión con `@supabase/ssr`) y `app/auth/callback/route.ts`; actualizar `SessionUser` en `lib/types.ts`. `lib/session.ts` aún no se toca. Verificación: `pnpm lint` y `pnpm build` pasan y la app funciona igual que antes.
4. **Registro e inicio de sesión por email.** Reescribir `components/auth-form.tsx` (pestañas, validación, errores, panel `REVISA TU CORREO`, redirecciones según `useAuth()`); cambiar `components/nav.tsx`, `components/game-player.tsx` y `components/hall-client.tsx` para importar de `lib/auth/session`; mostrar `{name}` y `SALIR` en el navbar; borrar `lib/session.ts`. Verificación: crear una cuenta, confirmar el correo, entrar, ver el nombre en el navbar y salir.
5. **Puntuaciones con cuenta.** Actualizar `saveScore` (`userId`, `SaveScoreResult`), `GamePlayer` (nombre del perfil, `userId`) y `GameOverModal` (`nameLocked`, mensaje de nombre reservado). Verificación: con sesión, una puntuación queda con `user_id` y `player_name` del perfil; como invitado con un nombre reservado el modal muestra el aviso.
6. **Recuperar contraseña.** Crear `app/auth/recuperar/page.tsx`, `app/auth/nueva-contrasena/page.tsx` y sus formularios cliente; añadir el enlace en `/auth`. Verificación: pedir el enlace, abrirlo, fijar una contraseña nueva y entrar con ella.
7. **Google, GitHub y elección de nombre.** Activar los proveedores en el panel con sus credenciales; conectar los botones de `/auth` con `signInWithOAuth`; crear `app/auth/nombre/page.tsx` y su formulario; añadir el estado `needs-name` y el enlace `ELEGIR NOMBRE` en el navbar. Verificación: un login social nuevo termina en `/auth/nombre`, crea el perfil y deja la sesión activa.
8. **Documentación.** Reemplazar en `CLAUDE.md` la frase "Login is client-only…" por el modelo nuevo (Supabase Auth, `profiles`, `scores.user_id`, `proxy.ts`, `lib/auth/`), anotar la configuración manual del panel y revisar `README.md` si menciona el login. Verificación: `CLAUDE.md` ya no menciona `lib/session.ts` ni `av_user`.

---

## Acceptance criteria

- [ ] `pnpm lint` y `pnpm build` terminan sin errores.
- [ ] `lib/session.ts` no existe y ningún archivo importa de él ni usa la clave `av_user`.
- [ ] Registrarse con nombre, correo y contraseña válidos muestra `REVISA TU CORREO` y no crea sesión hasta confirmar.
- [ ] Tras abrir el enlace del correo se llega a `/` con sesión iniciada y el navbar muestra el nombre en mayúsculas.
- [ ] Existe una fila en `profiles` con `id` igual al de `auth.users` y `username` igual al nombre elegido.
- [ ] Registrar un nombre que ya existe (con cualquier combinación de mayúsculas) muestra `Ese nombre de jugador ya está en uso.` y no crea cuenta.
- [ ] Un nombre con menos de 3 o más de 10 caracteres, o con caracteres fuera de `A–Z 0–9 _`, se rechaza en el formulario y en la base.
- [ ] Una contraseña de menos de 8 caracteres se rechaza en el formulario.
- [ ] Iniciar sesión con credenciales incorrectas muestra `Correo o contraseña incorrectos.`
- [ ] Iniciar sesión con un correo sin confirmar muestra el aviso de confirmación.
- [ ] Recargar la página mantiene la sesión (cookies refrescadas por `proxy.ts`).
- [ ] `SALIR` cierra la sesión y el navbar vuelve a mostrar `Iniciar Sesión`.
- [ ] Con sesión, visitar `/auth` redirige a `/`.
- [ ] Con sesión, el modal de fin de partida muestra el nombre del perfil en solo lectura.
- [ ] Con sesión, la fila guardada en `scores` tiene `user_id` y `player_name` igual a `profiles.username`, aunque el cliente enviara otro nombre.
- [ ] Un intento de insertar en `scores` con el `user_id` de otra cuenta lo rechaza la base (RLS).
- [ ] Como invitado, se puede guardar una puntuación con un nombre libre no reservado y queda con `user_id` nulo.
- [ ] Como invitado, guardar con el nombre de un jugador registrado falla con `nombre_reservado` y el modal muestra `Ese nombre pertenece a un jugador registrado. Elige otro.`
- [ ] Las puntuaciones anteriores a la migración siguen visibles en el Salón de la Fama y en el Detalle de cada juego.
- [ ] `/auth/recuperar` muestra el mismo mensaje con un correo registrado y con uno que no lo está.
- [ ] El enlace de recuperación lleva a `/auth/nueva-contrasena`, permite fijar una contraseña de 8 o más caracteres y después se entra con la nueva (la antigua deja de valer).
- [ ] `/auth/nueva-contrasena` sin sesión redirige a `/auth`.
- [ ] El botón `GOOGLE` inicia sesión con Google y el botón `GITHUB` con GitHub.
- [ ] El primer login social lleva a `/auth/nombre`; al confirmar un nombre válido y libre se crea el perfil y se llega a `/`.
- [ ] Un segundo login social de la misma cuenta va directo a `/` sin pasar por `/auth/nombre`.
- [ ] Con sesión sin perfil, el navbar muestra `ELEGIR NOMBRE` y el reproductor trata al jugador como invitado.
- [ ] `/auth/callback` con un `code` inválido redirige a `/auth?error=enlace` y se ve el mensaje del enlace no válido.
- [ ] `/auth/callback?next=//otro-sitio.com` redirige a `/`, no a otro dominio.
- [ ] En móvil, el panel del menú muestra el nombre y `Cerrar sesión` cuando hay sesión.
- [ ] No hay secretos de Google, GitHub ni claves `service_role` en el repo ni en `.env.example`.
- [ ] `CLAUDE.md` describe el modelo de autenticación nuevo.

---

## Decisions

- **Sí:** Supabase Auth con email y contraseña más Google y GitHub. Decisión del usuario: ya están pintados los dos botones sociales en `/auth`.
- **No:** magic link y otros proveedores. Fuera de alcance; cada uno es configuración y flujos nuevos.
- **Sí:** un solo spec con todo. Decisión del usuario, aunque se recomendó partir en dos (email y recuperación primero, OAuth después) porque los pasos de OAuth dependen de crear apps externas en Google y GitHub. El plan lo mitiga: el paso 7 va el último y los 1–6 dejan la app funcional sin él.
- **Sí:** entrar con correo y tener un nombre de jugador aparte. Supabase Auth exige correo, y el ranking necesita un nombre público de 1–10 caracteres.
- **No:** entrar solo con usuario y contraseña. Habría que fabricar un correo interno falso.
- **Sí:** nombre 3–10 en `A–Z 0–9 _`, único, guardado en mayúsculas. Evita suplantaciones visuales y cabe en el límite 1–10 de `scores`. La unicidad sin distinguir mayúsculas sale de guardarlo ya en mayúsculas.
- **Sí:** contraseña de 8 o más caracteres. Sube el mínimo por defecto de Supabase (6).
- **Sí:** confirmación de correo obligatoria con `/auth/callback`. Evita cuentas con correos ajenos y la misma ruta sirve a OAuth y a la recuperación.
- **No:** entrar al registrarse sin confirmar. Cualquiera podría registrar el correo de otra persona.
- **Sí:** el perfil se crea con un trigger sobre `auth.users` a partir de `raw_user_meta_data.player_name`. Con la confirmación activa el registro no deja sesión, así que el cliente no podría insertar el perfil bajo RLS.
- **No:** crear el perfil desde el cliente tras registrarse. Fallaría por RLS y dejaría cuentas sin nombre.
- **Sí:** la clave de metadatos se llama `player_name`, no `username` ni `name`. Google y GitHub rellenan sus propias claves y no deben crear un perfil sin que el jugador elija el nombre.
- **Sí:** pantalla obligatoria `/auth/nombre` para el login social. El jugador elige su nombre en lugar de heredar uno del proveedor, que podría chocar con otro o no caber en 10 caracteres.
- **No:** nombre autogenerado desde Google o GitHub.
- **Sí:** el invitado puede seguir puntuando con nombre libre. No rompe el ranking existente ni la entrada fácil al juego.
- **No:** exigir sesión para guardar. Dejaría fuera a quien solo quiere probar y obligaría a decidir qué hacer con las filas antiguas.
- **Sí:** un nombre registrado queda reservado: la base rechaza a un invitado que lo use (`nombre_reservado`). Sin esto, la cuenta no protegería el nombre.
- **Sí:** con sesión, la base sobrescribe `player_name` con el del perfil. El cliente no puede falsear el nombre y el modal se bloquea solo por comodidad.
- **No:** nombre editable con sesión. El vínculo entre cuenta y ranking perdería sentido.
- **Sí:** las reglas de identidad viven en un trigger de la base y no solo en el cliente. La clave publishable es pública y cualquiera puede llamar a la API directamente.
- **Sí:** `lib/session.ts` se borra y se sustituye por `lib/auth/session.ts` con `useSession()` compatible. Navbar, reproductor y Salón solo cambian el import. Decisión del usuario; no conviven dos fuentes de verdad.
- **No:** migrar `av_user`. Quien lo tenga queda como invitado; el nombre antiguo no está verificado.
- **Sí:** `proxy.ts` solo refresca la sesión. Consultar `profiles` en cada petición cargaría la base sin necesidad; las redirecciones por estado se hacen en el cliente con `useAuth()`.
- **Sí:** la comprobación previa de nombre libre se hace con un `select` a `profiles`, que ya es público. La unicidad real la garantiza el índice único; la comprobación solo mejora el mensaje.
- **Sí:** `/auth/recuperar` responde siempre igual. Evita revelar qué correos tienen cuenta.
- **Sí:** sin variables de entorno nuevas. Las URL de retorno usan `window.location.origin` y los secretos OAuth viven en el panel de Supabase.
- **Sí:** `saveScore` devuelve `reason` opcional en el fallo. Sigue sin lanzar nunca y el resto de consultas no cambia el contrato de SPEC 06.
- **No:** `service_role` en ningún sitio. Ni el trigger ni el cliente la necesitan.

---

## Risks

| Riesgo                                                                                   | Mitigación                                                                                                                                     |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| El enlace de confirmación se abre en otro dispositivo o navegador (PKCE sin verificador) | El intercambio falla y se redirige a `/auth?error=enlace`; el mensaje aclara que el correo ya está confirmado y se puede entrar.               |
| Un nombre repetido hace fallar `handle_new_user` y Supabase devuelve un error genérico   | La comprobación previa lo evita en casi todos los casos; si aun así falla, el mapa de errores muestra el aviso de nombre en uso o el genérico. |
| Cuenta social sin perfil (el jugador cierra la pestaña antes de elegir nombre)           | Estado `needs-name`: el navbar muestra `ELEGIR NOMBRE` y el jugador puntúa como invitado hasta que lo complete.                                |
| El correo de Supabase tiene un límite de envíos por hora                                 | Mensaje `Demasiados intentos`; para producción se podrá conectar un SMTP propio en otro spec.                                                  |
| Un nuevo jugador elige un nombre que ya figura en puntuaciones antiguas de invitado      | Se acepta: esas filas siguen con `user_id` nulo. `getBestMark` busca por nombre y las mostrará junto a las nuevas.                             |
| `scores.user_id` queda legible (el `select` de `scores` es de tabla completa)            | Es un UUID aleatorio sin correo asociado: `profiles` no guarda el correo. Se acepta.                                                           |
| `useSession()` devuelve `null` mientras carga y el nombre parpadea de `INVITADO` a real  | Dura lo que tarda la lectura de la sesión; no se puede guardar antes de acabar una partida. `loading` evita pintar el botón de cuenta.         |
| Un cambio mal hecho en las políticas de `scores` bloquea el guardado de puntuaciones     | El paso 1 se verifica con SQL de invitado, de invitado con nombre reservado y de cuenta antes de tocar el cliente.                             |
| Credenciales OAuth mal configuradas o redirect URL ausente                               | El paso 7 es el último y el resto de la app funciona sin él; la lista de la sección de configuración enumera las URL exactas.                  |

---

## What is **not** in this spec

- Página de cuenta para cambiar nombre, correo o contraseña, ni eliminar la cuenta.
- Perfil público, avatar y estadísticas.
- Reclamar o migrar puntuaciones antiguas y el nombre de `av_user`.
- Magic link, MFA y otros proveedores OAuth.
- Roles, rutas protegidas y administración.
- Plantillas de correo o SMTP propios.
- Cambios en el formulario de contacto, en los motores de juego o en los skins.
- Tests automatizados.

Cada uno de ellos, si llega, va en su propio spec.
