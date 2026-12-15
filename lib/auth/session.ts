"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { SessionUser } from "@/lib/types";

export type AuthStatus = "loading" | "guest" | "needs-name" | "user";

type AuthState = { status: AuthStatus; user: SessionUser | null };

const LOADING: AuthState = { status: "loading", user: null };
const GUEST: AuthState = { status: "guest", user: null };

// Store de módulo (mismo patrón que tenía `lib/session.ts`): el snapshot es
// un objeto estable que solo cambia cuando cambia la sesión o el perfil.
let state: AuthState = LOADING;
let started = false;
let requestId = 0;
const listeners = new Set<() => void>();

function set(next: AuthState) {
  state = next;
  listeners.forEach((cb) => cb());
}

async function resolve(session: Session | null) {
  const id = ++requestId; // descarta respuestas de lecturas anteriores
  if (!session) {
    set(GUEST);
    return;
  }
  const { data, error } = await createClient()
    .from("profiles")
    .select("username")
    .eq("id", session.user.id)
    .maybeSingle();
  if (id !== requestId) return;
  if (error) {
    // Sin poder leer el perfil no se puede afirmar nada: se trata como invitado.
    set(GUEST);
    return;
  }
  set(
    data
      ? {
          status: "user",
          user: { id: session.user.id, name: data.username },
        }
      : { status: "needs-name", user: null },
  );
}

function start() {
  if (started) return;
  started = true;
  // INITIAL_SESSION se emite al suscribirse y cubre la lectura inicial.
  // No se hacen llamadas a Supabase dentro del callback (riesgo de bloqueo):
  // se difiere con setTimeout.
  createClient().auth.onAuthStateChange((_event, session) => {
    setTimeout(() => void resolve(session), 0);
  });
}

function subscribe(cb: () => void) {
  start();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

const getSnapshot = () => state;
const getServerSnapshot = () => LOADING;

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// `user` solo con status 'user'; en cualquier otro caso, null.
export function useSession(): SessionUser | null {
  const { status, user } = useAuth();
  return useMemo(() => (status === "user" ? user : null), [status, user]);
}

// Vuelve a leer el perfil (p. ej. tras crearlo en /auth/nombre).
export async function refreshAuth(): Promise<void> {
  const { data } = await createClient().auth.getSession();
  await resolve(data.session);
}

export async function signOut(): Promise<void> {
  await createClient().auth.signOut();
  // onAuthStateChange(SIGNED_OUT) actualiza el store; se fuerza por si falla.
  set(GUEST);
}
