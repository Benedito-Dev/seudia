export function EmBreve({ titulo }: { titulo: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
      <h1 className="t-screen-title" style={{ margin: 0 }}>
        {titulo}
      </h1>
      <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
        Esta tela chega em breve.
      </p>
    </div>
  );
}
