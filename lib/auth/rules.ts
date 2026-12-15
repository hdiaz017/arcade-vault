// Mismos límites que las restricciones de la base (`profiles.username`) y
// que la configuración de Supabase Auth (contraseña mínima).
export const USERNAME_RE = /^[A-Z0-9_]{3,10}$/;
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 10;
export const PASSWORD_MIN = 8;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toUpperCase();
}

// Devuelven un mensaje en español, o null si el valor es válido.
export function validateUsername(name: string): string | null {
  const n = normalizeUsername(name);
  if (n.length < USERNAME_MIN || n.length > USERNAME_MAX) {
    return `El nombre debe tener entre ${USERNAME_MIN} y ${USERNAME_MAX} caracteres.`;
  }
  if (!USERNAME_RE.test(n)) {
    return "Usa solo letras A–Z, números y guion bajo (_).";
  }
  return null;
}

export function validatePassword(pass: string): string | null {
  if (pass.length < PASSWORD_MIN) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`;
  }
  return null;
}

export function validateEmail(email: string): string | null {
  if (!EMAIL_RE.test(email.trim())) return "Introduce un correo válido.";
  return null;
}
