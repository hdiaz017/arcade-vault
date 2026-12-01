"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="fade-in" style={{ textAlign: "center", padding: "80px 32px" }}>
      <p className="scores-status error" role="alert">
        NO SE PUDO CARGAR ESTA PANTALLA
      </p>
      <button type="button" className="btn lg" onClick={() => retry()}>
        REINTENTAR
      </button>
    </div>
  );
}
