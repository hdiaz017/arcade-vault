"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth-shell";
import { useAuth } from "@/lib/auth/session";
import { validatePassword } from "@/lib/auth/rules";
import { createClient } from "@/lib/supabase/client";

type Errors = { pass?: string; repeat?: string };

export default function NewPasswordForm() {
  const router = useRouter();
  const uid = useId();
  const { status } = useAuth();
  const [pass, setPass] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Sin sesión (enlace sin abrir o caducado) no hay nada que cambiar.
  useEffect(() => {
    if (status === "guest") router.replace("/auth");
  }, [status, router]);

  if (status === "loading" || status === "guest") return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFormError(null);
    const next: Errors = {
      pass: validatePassword(pass) ?? undefined,
      repeat: pass !== repeat ? "Las contraseñas no coinciden." : undefined,
    };
    setErrors(next);
    if (next.pass || next.repeat) return;

    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: pass });
    if (error) {
      setFormError(
        error.code === "same_password"
          ? "La contraseña nueva debe ser distinta de la actual."
          : error.code === "weak_password"
            ? "La contraseña es demasiado débil. Prueba con otra."
            : error.code?.startsWith("over_") || error.status === 429
              ? "Demasiados intentos. Espera unos minutos."
              : "No se pudo completar la operación. Inténtalo de nuevo.",
      );
      setBusy(false);
      return;
    }
    router.push("/");
  };

  return (
    <AuthShell title="NUEVA CONTRASEÑA">
      <form onSubmit={submit} noValidate style={{ marginTop: 18 }}>
        <div className="field">
          <label htmlFor={`${uid}-pass`}>Nueva contraseña</label>
          <input
            id={`${uid}-pass`}
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            autoComplete="new-password"
            placeholder="••••••••"
            disabled={busy}
            aria-invalid={!!errors.pass}
            aria-describedby={`${uid}-pass-msg`}
          />
          {errors.pass ? (
            <div id={`${uid}-pass-msg`} className="field-error" role="alert">
              {errors.pass}
            </div>
          ) : (
            <div id={`${uid}-pass-msg`} className="field-hint">
              mínimo 8 caracteres
            </div>
          )}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-repeat`}>Repetir contraseña</label>
          <input
            id={`${uid}-repeat`}
            type="password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            autoComplete="new-password"
            placeholder="••••••••"
            disabled={busy}
            aria-invalid={!!errors.repeat}
            aria-describedby={`${uid}-repeat-msg`}
          />
          {errors.repeat && (
            <div id={`${uid}-repeat-msg`} className="field-error" role="alert">
              {errors.repeat}
            </div>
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
          GUARDAR CONTRASEÑA
        </button>
      </form>
    </AuthShell>
  );
}
