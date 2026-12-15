// Marco común de las pantallas de cuenta secundarias (recuperar, nueva
// contraseña, nombre): mismo `.auth-card` que `/auth`, con título propio.
export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark"></div>
          <h2 className="neon-cyan">{title}</h2>
          {subtitle && (
            <div
              style={{
                fontSize: 13,
                lineHeight: 1.5,
                color: "var(--ink-dim)",
                marginTop: 10,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
