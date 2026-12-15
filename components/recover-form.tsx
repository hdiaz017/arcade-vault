"use client";

import { useId, useState } from "react";
import Link from "next/link";
import AuthShell from "@/components/auth-shell";
import { validateEmail } from "@/lib/auth/rules";
import { createClient } from "@/lib/supabase/client";

const SENT =
  "Si el correo está registrado, recibirás un enlace para elegir una contraseña nueva.";

export default function RecoverForm() {
  const uid = useId();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFormError(null);
    const invalid = validateEmail(email);
    setFieldError(invalid);
    if (invalid) return;

    setBusy(true);
    const { error } = await createClient().auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/nueva-contrasena`,
      },
    );
    setBusy(false);
    if (error) {
      // Supabase no distingue correos con y sin cuenta: solo fallan el límite y la red.
      setFormError(
        error.code?.startsWith("over_") || error.status === 429
          ? "Demasiados intentos. Espera unos minutos."
          : "No se pudo completar la operación. Inténtalo de nuevo.",
      );
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell
      title="RECUPERAR ACCESO"
      subtitle="Escribe el correo de tu cuenta y te enviamos un enlace para elegir una contraseña nueva."
    >
      {sent ? (
        <div className="auth-notice" role="status">
          <p style={{ marginTop: 0 }}>{SENT}</p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate style={{ marginTop: 18 }}>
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
              aria-invalid={!!fieldError}
              aria-describedby={`${uid}-email-msg`}
            />
            {fieldError && (
              <div id={`${uid}-email-msg`} className="field-error" role="alert">
                {fieldError}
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
            ENVIAR ENLACE
          </button>
        </form>
      )}
      <div className="auth-forgot">
        <Link href="/auth">Volver a iniciar sesión</Link>
      </div>
    </AuthShell>
  );
}
