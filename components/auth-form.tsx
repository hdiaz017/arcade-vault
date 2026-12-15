"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth/session";
import {
  USERNAME_MAX,
  normalizeUsername,
  validateEmail,
  validatePassword,
  validateUsername,
} from "@/lib/auth/rules";

type Tab = "in" | "up";
type FieldErrors = { user?: string; email?: string; pass?: string };

const MSG = {
  nameTaken: "Ese nombre de jugador ya está en uso.",
  badLogin: "Correo o contraseña incorrectos.",
  unconfirmed: "Confirma tu correo antes de entrar. Revisa tu bandeja.",
  rate: "Demasiados intentos. Espera unos minutos.",
  generic: "No se pudo completar la operación. Inténtalo de nuevo.",
  badLink:
    "El enlace no es válido, caducó o se abrió en otro dispositivo. Si acabas de confirmar tu correo, ya puedes iniciar sesión.",
};

type AuthErr = { code?: string; status?: number; message?: string };

function mapError(err: AuthErr): string {
  const code = err.code ?? "";
  if (code === "invalid_credentials") return MSG.badLogin;
  if (code === "email_not_confirmed") return MSG.unconfirmed;
  if (code.startsWith("over_") || err.status === 429) return MSG.rate;
  // Un nombre repetido hace fallar el trigger `handle_new_user`.
  if (code === "unexpected_failure" || /database error/i.test(err.message ?? "")) {
    return MSG.nameTaken;
  }
  return MSG.generic;
}

export default function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const uid = useId();
  const { status } = useAuth();

  const [tab, setTab] = useState<Tab>("in");
  const [user, setUser] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(
    params.get("error") === "enlace" ? MSG.badLink : null,
  );
  const [sentTo, setSentTo] = useState<string | null>(null);

  // Con sesión no hay nada que hacer aquí (las redirecciones van en el cliente).
  useEffect(() => {
    if (status === "user") router.replace("/");
    else if (status === "needs-name") router.replace("/auth/nombre");
  }, [status, router]);

  const switchTab = (next: Tab) => {
    setTab(next);
    setFieldErrors({});
    setFormError(null);
  };

  const signIn = async () => {
    const errors: FieldErrors = {
      email: validateEmail(email) ?? undefined,
      pass: pass ? undefined : "Introduce tu contraseña.",
    };
    if (errors.email || errors.pass) return setFieldErrors(errors);

    setBusy(true);
    const { error } = await createClient().auth.signInWithPassword({
      email: email.trim(),
      password: pass,
    });
    // En éxito, onAuthStateChange actualiza `useAuth()` y el efecto redirige.
    if (error) {
      setFormError(mapError(error));
      setBusy(false);
    }
  };

  const signUp = async () => {
    const errors: FieldErrors = {
      user: validateUsername(user) ?? undefined,
      email: validateEmail(email) ?? undefined,
      pass: validatePassword(pass) ?? undefined,
    };
    if (errors.user || errors.email || errors.pass) return setFieldErrors(errors);

    setBusy(true);
    const supabase = createClient();
    const name = normalizeUsername(user);

    // Solo mejora el mensaje: la unicidad real la garantiza el índice único.
    const { data: taken, error: lookupError } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", name)
      .maybeSingle();
    if (lookupError) {
      setFormError(MSG.generic);
      return setBusy(false);
    }
    if (taken) {
      setFieldErrors({ user: MSG.nameTaken });
      return setBusy(false);
    }

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password: pass,
      options: {
        data: { player_name: name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      if (mapError(error) === MSG.nameTaken) setFieldErrors({ user: MSG.nameTaken });
      else setFormError(mapError(error));
      return setBusy(false);
    }
    // Con la confirmación activa no hay sesión; un correo ya registrado
    // tampoco da error (Supabase no lo revela): mismo panel en ambos casos.
    setSentTo(email.trim());
    setBusy(false);
  };

  const oauth = async (provider: "google" | "github") => {
    if (busy) return;
    setFieldErrors({});
    setFormError(null);
    setBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    // En éxito el navegador sale hacia el proveedor: no se reactivan los botones.
    if (error) {
      setFormError(mapError(error));
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFieldErrors({});
    setFormError(null);
    void (tab === "in" ? signIn() : signUp());
  };

  if (status === "user" || status === "needs-name") return null;

  const header = (
    <div className="auth-header">
      <div className="mark"></div>
      <h2 className="neon-cyan">ARCADE VAULT</h2>
      <div
        className="mono"
        style={{
          fontSize: 11,
          color: "var(--ink-faint)",
          letterSpacing: "0.16em",
          marginTop: 6,
        }}
      >
        ACCESO AL SISTEMA · v2.6
      </div>
    </div>
  );

  if (sentTo) {
    return (
      <div className="av-auth-wrap fade-in">
        <div className="auth-card">
          {header}
          <div className="auth-notice" role="status">
            <div className="pixel neon-cyan" style={{ fontSize: 12 }}>
              REVISA TU CORREO
            </div>
            <p>
              Te enviamos un enlace de confirmación a <strong>{sentTo}</strong>.
              Ábrelo para activar tu cuenta y entrar.
            </p>
          </div>
          <button
            type="button"
            className="btn lg"
            style={{ width: "100%", marginTop: 8 }}
            onClick={() => {
              setSentTo(null);
              setPass("");
              switchTab("in");
            }}
          >
            INICIAR SESIÓN
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        {header}

        <div className="auth-tabs">
          <button
            type="button"
            className={tab === "in" ? "on" : ""}
            onClick={() => switchTab("in")}
            disabled={busy}
          >
            INICIAR SESIÓN
          </button>
          <button
            type="button"
            className={tab === "up" ? "on" : ""}
            onClick={() => switchTab("up")}
            disabled={busy}
          >
            CREAR CUENTA
          </button>
        </div>

        <form onSubmit={submit} noValidate>
          {tab === "up" && (
            <div className="field slide-in">
              <label htmlFor={`${uid}-user`}>Nombre de jugador</label>
              <input
                id={`${uid}-user`}
                value={user}
                onChange={(e) => setUser(e.target.value.toUpperCase())}
                maxLength={USERNAME_MAX + 2}
                autoComplete="username"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="PX_KAI"
                disabled={busy}
                aria-invalid={!!fieldErrors.user}
                aria-describedby={`${uid}-user-msg`}
              />
              {fieldErrors.user ? (
                <div id={`${uid}-user-msg`} className="field-error" role="alert">
                  {fieldErrors.user}
                </div>
              ) : (
                <div id={`${uid}-user-msg`} className="field-hint">
                  3–10 · A–Z 0–9 _
                </div>
              )}
            </div>
          )}

          <div className="field">
            <label htmlFor={`${uid}-email`}>Correo electrónico</label>
            <input
              id={`${uid}-email`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="jugador@vault.gg"
              disabled={busy}
              aria-invalid={!!fieldErrors.email}
              aria-describedby={`${uid}-email-msg`}
            />
            {fieldErrors.email && (
              <div id={`${uid}-email-msg`} className="field-error" role="alert">
                {fieldErrors.email}
              </div>
            )}
          </div>

          <div className="field">
            <label htmlFor={`${uid}-pass`}>Contraseña</label>
            <input
              id={`${uid}-pass`}
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              autoComplete={tab === "in" ? "current-password" : "new-password"}
              placeholder="••••••••"
              disabled={busy}
              aria-invalid={!!fieldErrors.pass}
              aria-describedby={`${uid}-pass-msg`}
            />
            {fieldErrors.pass ? (
              <div id={`${uid}-pass-msg`} className="field-error" role="alert">
                {fieldErrors.pass}
              </div>
            ) : (
              tab === "up" && (
                <div id={`${uid}-pass-msg`} className="field-hint">
                  mínimo 8 caracteres
                </div>
              )
            )}
          </div>

          {formError && (
            <div className="auth-error" role="alert">
              {formError}
            </div>
          )}

          <button
            className="btn lg"
            type="submit"
            disabled={busy}
            style={{ width: "100%", marginTop: 8 }}
          >
            {tab === "in" ? "ENTRAR AL VAULT" : "CREAR Y JUGAR"}
          </button>

          {tab === "in" && (
            <div className="auth-forgot">
              <Link href="/auth/recuperar">¿Olvidaste tu contraseña?</Link>
            </div>
          )}
        </form>

        <button
          type="button"
          className="btn ghost"
          style={{ width: "100%", marginTop: 10 }}
          onClick={() => router.push("/")}
        >
          JUGAR COMO INVITADO
        </button>

        <div className="auth-divider">O CONTINÚA CON</div>
        <div className="social">
          <button
            className="btn ghost"
            type="button"
            disabled={busy}
            onClick={() => void oauth("google")}
          >
            ◆ &nbsp;GOOGLE
          </button>
          <button
            className="btn ghost"
            type="button"
            disabled={busy}
            onClick={() => void oauth("github")}
          >
            ▣ &nbsp;GITHUB
          </button>
        </div>

        <div
          style={{
            marginTop: 18,
            textAlign: "center",
            fontSize: 11,
            color: "var(--ink-faint)",
            letterSpacing: "0.1em",
          }}
        >
          AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
        </div>
      </div>
    </div>
  );
}
