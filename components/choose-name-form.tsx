"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth-shell";
import { refreshAuth, useAuth } from "@/lib/auth/session";
import {
  USERNAME_MAX,
  normalizeUsername,
  validateUsername,
} from "@/lib/auth/rules";
import { createClient } from "@/lib/supabase/client";

const NAME_TAKEN = "Ese nombre de jugador ya está en uso.";
const GENERIC = "No se pudo completar la operación. Inténtalo de nuevo.";

export default function ChooseNameForm() {
  const router = useRouter();
  const uid = useId();
  const { status } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "guest") router.replace("/auth");
    else if (status === "user") router.replace("/");
  }, [status, router]);

  if (status !== "needs-name") return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFormError(null);
    const invalid = validateUsername(name);
    setFieldError(invalid);
    if (invalid) return;

    setBusy(true);
    const supabase = createClient();
    const username = normalizeUsername(name);

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setBusy(false);
      return router.replace("/auth");
    }

    // Solo mejora el mensaje: la unicidad real la garantiza el índice único.
    const { data: taken, error: lookupError } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();
    if (lookupError) {
      setFormError(GENERIC);
      return setBusy(false);
    }
    if (taken) {
      setFieldError(NAME_TAKEN);
      return setBusy(false);
    }

    const { error } = await supabase
      .from("profiles")
      .insert({ id: auth.user.id, username });
    if (error) {
      // 23505: otro envío se llevó el nombre entre la comprobación y el alta.
      if (error.code === "23505") setFieldError(NAME_TAKEN);
      else setFormError(GENERIC);
      return setBusy(false);
    }
    await refreshAuth(); // el efecto de arriba redirige a `/` al pasar a 'user'
  };

  return (
    <AuthShell
      title="ELIGE TU NOMBRE"
      subtitle="Es el nombre que verá todo el mundo en el Salón de la Fama. No se podrá cambiar."
    >
      <form onSubmit={submit} noValidate style={{ marginTop: 18 }}>
        <div className="field">
          <label htmlFor={`${uid}-name`}>Nombre de jugador</label>
          <input
            id={`${uid}-name`}
            value={name}
            onChange={(e) => setName(e.target.value.toUpperCase())}
            maxLength={USERNAME_MAX + 2}
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="PX_KAI"
            disabled={busy}
            aria-invalid={!!fieldError}
            aria-describedby={`${uid}-name-msg`}
          />
          {fieldError ? (
            <div id={`${uid}-name-msg`} className="field-error" role="alert">
              {fieldError}
            </div>
          ) : (
            <div id={`${uid}-name-msg`} className="field-hint">
              3–10 · A–Z 0–9 _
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
          CONFIRMAR NOMBRE
        </button>
      </form>
    </AuthShell>
  );
}
