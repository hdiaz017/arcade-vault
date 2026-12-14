# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online games platform where players compete for the highest scores. UI copy, specs, code comments and the README are in Spanish; keep new content in Spanish.

Current state (specs 01–08):

- Screens: Home (`/`), Biblioteca (`/games`), game detail (`/juegos/[id]`), player (`/juegos/[id]/jugar`), Salón de la Fama (`/salon`), About + contact form (`/about`), login (`/auth`).
- Playable games: **ASTEROIDS**, **TETRIS**, **ARKANOID**, each with a Supabase-backed leaderboard.
- Contact form sends email with Resend through a Server Action (`app/about/actions.ts`, validation in `lib/contact.ts`, honeypot field `website`).
- "Login" is client-only: `lib/session.ts` stores `{ name }` in `localStorage` (`av_user`) via `useSyncExternalStore`. There is no Supabase Auth yet.

Commands (pnpm): `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm check:supabase` (verifies `.env` credentials against the real project). There is no test suite.

## Workflow: Spec Driven Design

Every feature goes through a spec in `specs/NN-slug.md` (Spanish, `**Status:** draft → approved → implemented`):

- `/spec` — designs a spec (asks questions first, never writes code).
- `/spec-impl NN-slug` — implements an **approved** spec on branch `spec-NN-slug`. Config in `specs/.spec-config.yml` (`AutoCreateBranch: true`, `AutoCommitSteps: false`).
- `/nuevo-juego <reference folder | description>` — project skill that writes `specs/NN-juego-<id>.md` for a new game (game + catalog + Supabase registration + leaderboard in one spec). Only writes the spec; implement with `/spec-impl`. Its guides (`plataforma.md`, `supabase.md`, `spec-juego.md`) describe the game platform contract.

- `/spec-impl-game NN-slug | specs/game-jam/<id>/spec.md` — project skill, same flow as `/spec-impl` for **new-game specs**; once the last step is done it launches, sequentially (never in parallel), the `skin-designer` agent and then `mobile-porter` on that game (the second only runs if the first succeeds). Branch is `spec-NN-slug`, or `spec-game-jam-<id>` for game-jam specs. Nobody commits (except per-step commits if `AutoCommitSteps: true`).

Skills live in `.agents/skills/` and are symlinked from `.claude/skills/`. `spec` and `spec-impl` come from `Klerith/fernando-skills` (pinned in `skills-lock.json`); `nuevo-juego` and `spec-impl-game` are local to this repo.

### Agent: `game-planner`

Subagent in `.claude/agents/game-planner.md` that plans and decides which new game fits the platform, before `/nuevo-juego`. It only plans (no specs, no code):

- Reads the catalog (`lib/games.ts`, `lib/types.ts`, `lib/engine/meta.ts`), the engine contract and `.agents/skills/nuevo-juego/plataforma.md`, scores candidates against fit criteria (competitive score, short single-player canvas game, keyboard controls, CRT look, catalog variety, effort, originality: genres/mechanics, never a recreation of a specific existing game).
- Returns 1–3 proposals plus a recommendation and the exact `/nuevo-juego <descripción>` to run next.
- Memory of what it already suggested, so it doesn't repeat itself:
  - `references/suggested-games.md` — the shared log: summary table (states `sugerido → elegido → spec → implementado | descartado`), catalog gaps, games already on the platform and one entry per suggestion with its history. The agent updates it on every run; keep it in sync when a suggestion is chosen, specced or implemented.
  - `.claude/agent-memory/game-planner/MEMORY.md` — its native project memory (`memory: project`, versioned): user preferences, decisions and why ideas were discarded.

### Agent: `game-jam`

Subagent in `.claude/agents/game-jam.md`: given a **theme**, it autonomously designs an original game and writes one spec at `specs/game-jam/<game-id>/spec.md` (status `draft`, header `SPEC GAME JAM`, no global `NN`), following the shape and detail of `specs/07-juego-tetris.md` and `specs/08-juego-arkanoid.md`.

- It cannot ask questions: it decides everything, justifies it in **Decisions** and lists its assumptions in its reply. Review them before setting the spec to `approved`.
- Only writes the spec and `.claude/agent-memory/game-jam/MEMORY.md` (themes and ids already used). No code, no Supabase writes, does not touch `references/` (not even `suggested-games.md`).
- Implement with `/spec-impl`, passing the full path `specs/game-jam/<game-id>/spec.md`.

### Agent: `skin-designer`

Subagent in `.claude/agents/skin-designer.md` that makes sure every playable game has at least three skins — `clasico` (default, today's look unchanged), `neon` and `retro` — all on a dark background with checked WCAG contrast (≥ 4.5:1 canvas text, ≥ 3:1 game elements).

- **One game per run, only the one the user names** (an id from `lib/engine/registry.ts`); with no game, several or "all", it only shows the status and asks for one.
- Unlike the other agents it **writes code directly** (no spec): audits that game, creates the shared skin infrastructure if missing, writes `lib/<id>/skins.ts` palettes, wires them into the engine and sets `skins: true` in `meta.ts`, then runs `pnpm lint` and `pnpm build`. It never commits and stops on `main`.
- Skin contract (section 2 of the agent): `lib/engine/skins.ts` (`SkinId`, `DEFAULT_SKIN`), optional `options.skin` in `CreateGame` and optional `GameHandle.setSkin` (required when `meta.skins` is `true`), per-game `lib/<id>/skins.ts`, player preference in `localStorage` (`av_skin_<gameId>`, `lib/skin-preference.ts`) and a CLÁSICO / NEÓN / RETRO selector in the player HUD shown only for games with `skins: true`.
- Log: `references/games-with-skin.md` — infrastructure status, summary table per game (`pendiente → en curso → completo`) and one detail entry per game (palettes, contrast, notes). The agent updates it on every run; keep it in sync with `meta.skins`.
- Memory: `.claude/agent-memory/skin-designer/MEMORY.md` (shared `neon`/`retro` palettes, learnings).

### Agent: `mobile-porter`

Subagent in `.claude/agents/mobile-porter.md` that ports **one new game** to touch devices, applying the SPEC 09 contract (fixed d-pad + `B`/`A` pad pressing virtual keys). Only for games without `touch` in `meta.ts` (the ones coming out of `/nuevo-juego` or `game-jam`); ASTEROIDS, TETRIS and ARKANOID are already done.

- **One game per run, only the one the user names**; with no game, several, "all", an already-ported or not-yet-implemented game, it only shows the status and asks.
- Writes code directly (no spec): audits how the engine reads input (must go through `createKeyboard`, by `event.code`), maps actions to the six fixed slots, declares `touch` and the `controls` label in `meta.ts`, adds `pointermove`/`pointerdown` if the game uses the mouse, then runs `pnpm lint` and `pnpm build`. It never touches the pad components, the touch layout CSS or game rules, never commits and stops on `main`. If an action doesn't fit the six slots it reports it and proposes a spec.
- Log: `references/mobile-porting.md` — summary table per game (`pendiente → en curso → completo | bloqueado`) and one detail entry per game. Keep it in sync with `meta.touch`.
- Memory: `.claude/agent-memory/mobile-porter/MEMORY.md`.

Always use `/frontend-design` to design the UI. Visual reference templates are in `references/templates/`; original game sources to port are in `references/started-games/`. Never modify `references/`, except `references/suggested-games.md` (maintained by `game-planner`), `references/games-with-skin.md` (maintained by `skin-designer`) and `references/mobile-porting.md` (maintained by `mobile-porter`).

## Next.js version warning

This is Next.js 16.4 / React 19.3, with breaking changes from what you may know. `AGENTS.md` requires reading the relevant guide in `node_modules/next/dist/docs/` (`01-app`, `02-pages`, `03-architecture`, `04-community`) before writing Next.js code, and heeding deprecation notices. `AGENTS.md` is regenerated by `next dev`.

## Architecture notes

- App Router only (`app/`). Path alias `@/*` maps to the repo root. Pages use the globally typed `PageProps<"/route">` / `LayoutProps<"/">` helpers (no import).
- `next.config.ts` enables `cacheComponents`, `partialPrefetching`, and `experimental.agentFeedback`. With `cacheComponents`:
  - Anything that calls `cookies()` (including the server Supabase client) must render inside `<Suspense>`.
  - Cached reads use `"use cache"` + `cacheLife` (see `lib/catalog.ts`) with the cookie-less public client.
  - `/juegos/[id]` and `/juegos/[id]/jugar` set `export const instant = false` and read `params` outside Suspense so unknown ids return a real 404.
- Tailwind CSS v4 is wired through Turbopack rules (`@tailwindcss/turbopack` loader in `next.config.ts`), no PostCSS config. Theme tokens and the arcade/CRT styles live in `app/globals.css`.

### Supabase

- Clients in `lib/supabase/`: `server.ts` (SSR, cookies, per request), `client.ts` (browser), `public.ts` (no session; usable in `use cache`/prerender). Env is read lazily in `env.ts`. Types in `database.types.ts` (regenerate after schema changes).
- Env vars (`.env`, template in `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable only, never the secret key), `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`.
- Schema (`supabase/migrations/`): `games(id, title)` and `scores(game_id, player_name 1–10 chars trimmed, score 1–10 000 000)`. RLS: anyone can read; anyone can insert scores (only `game_id, player_name, score`). Each new game is registered with its own migration `insert into public.games`.
- Queries in `lib/scores/queries.ts` take the client as a parameter, never throw (return `{ ok: false }`), and use a 10 s timeout. Client-side validation mirrors the DB constraints in `lib/scores/rules.ts`.
- The Supabase MCP server is configured in `.mcp.json`.

### Game platform

A game is shown only if it is in **all three**: the `games` table, `lib/games.ts` (card text/cover), and `lib/engine/meta.ts` (playable metadata). `lib/catalog.ts` joins them.

- Engine contract: `lib/engine/types.ts` — `CreateGame(canvas, { onChange, onGameOver }) => GameHandle` (`setPaused`, `end`, `restart`, `destroy`); the engine reports a `GameSnapshot` (score, level, lives or `null`, optional `extra`).
- `lib/engine/meta.ts` (server-safe, no engines) holds controls, initial HUD, pause hint, touch notice and the optional `touch` layout; `lib/engine/registry.ts` (client-only) maps id → factory and is typed to have exactly the same ids.
- Shared keyboard helper: `lib/engine/keyboard.ts` (`isDown`, one-shot `pressed`, by `event.code`).
- Touch: `PlayableMeta.touch?: TouchLayout` (`lib/engine/touch.ts`) declares which `event.code` each slot of the fixed on-screen pad presses: d-pad `up/down/left/right` plus `b` and `a`; unused slots render disabled. `components/touch-controls.tsx` presses virtual keys through the bus in `lib/engine/virtual-keys.ts`, which `createKeyboard` listens to, so engines don't change. A game is playable on touch devices (`(hover: none) and (pointer: coarse)`) if `!needsKeyboard || touch === false || touch` is declared; otherwise it shows `touchNotice`. The touch player layout (`.av-player.is-touch`) fills `100dvh` and hides navbar and footer.
- Each game lives in `lib/<id>/` (constants, engine, draw, entities…); assets in `public/games/<id>/`.
- React side: `components/game-player.tsx` (HUD, pause, FIN, game-over modal with score saving, touch notice) wraps `components/game-canvas.tsx`. Leaderboards: `components/leaderboard.tsx` (detail) and `components/hall-client.tsx` (Salón).

To choose the next game, use the `game-planner` agent; to add it, run `/nuevo-juego` instead of wiring it by hand.
