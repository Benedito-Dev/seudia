"use client";

import { BotaoSair } from "@/components/botao-sair";

export default function ErroDaTela({ reset }: { error: Error; reset: () => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
      <h1 className="t-screen-title" style={{ margin: 0 }}>
        Não consegui carregar
      </h1>
      <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
        Algo falhou ao buscar seu dia. Tente de novo.
      </p>
      <button
        type="button"
        onClick={reset}
        className="t-body-strong"
        style={{
          alignSelf: "flex-start",
          minHeight: "var(--touch-min)",
          padding: "0 var(--space-4)",
          background: "var(--ink)",
          color: "var(--bg)",
          border: 0,
          borderRadius: "var(--radius-md)",
          cursor: "pointer",
        }}
      >
        Tentar de novo
      </button>
      {/* Mesmo com o banco fora do ar, dá para sair. */}
      <div style={{ maxWidth: 320 }}>
        <BotaoSair variante="cartao" />
      </div>
    </div>
  );
}
