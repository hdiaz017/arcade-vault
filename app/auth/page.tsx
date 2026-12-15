import { Suspense } from "react";
import type { Metadata } from "next";
import AuthForm from "@/components/auth-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

// AuthForm lee `?error=` con useSearchParams: con cacheComponents necesita Suspense.
export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthForm />
    </Suspense>
  );
}
