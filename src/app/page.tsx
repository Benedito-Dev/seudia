import { AlternarTema } from "@/components/alternar-tema";
import { Simbolo } from "@/components/simbolo";
import { sair } from "./entrar/acoes";

export default function Home() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        padding:
          "calc(var(--space-6) + env(safe-area-inset-top)) var(--space-5) calc(var(--space-6) + env(safe-area-inset-bottom))",
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-4)",
        maxWidth: 480,
        margin: "0 auto",
      }}
    >
      <header style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
        <Simbolo />
        <span className="t-label" style={{ flex: 1 }}>
          Seu Dia
        </span>
        <AlternarTema />
      </header>

      <h1 className="t-greeting" style={{ margin: 0 }}>
        Bom dia.
      </h1>
      <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
        A base está no ar. A tela Hoje chega na próxima fase.
      </p>

      <form action={sair} style={{ marginTop: "auto" }}>
        <button
          type="submit"
          className="t-label"
          style={{
            minHeight: "var(--touch-min)",
            padding: "0 var(--space-4)",
            background: "transparent",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            cursor: "pointer",
          }}
        >
          Sair
        </button>
      </form>
    </main>
  );
}
