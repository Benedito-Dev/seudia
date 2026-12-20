"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { editarDoneListAcao } from "@/app/acoes/trilha";
import { diaCurto } from "@/lib/rules/dia";
import { Voltar, juntar } from "./comum";
import ui from "./ui.module.css";

export function DoneListDeOntem({ dia, inicial }: { dia: string; inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [pendente, iniciar] = useTransition();

  function salvar() {
    setErro(null);
    iniciar(async () => {
      const r = await editarDoneListAcao(dia, texto);
      if (!r.ok) setErro(r.motivo);
      else setSalvo(true);
    });
  }

  return (
    <div className={`${ui.pagina} ${ui.estreita}`}>
      <header className={ui.topo}>
        <Voltar para="/" rotulo="Voltar para Hoje" />
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          Done-list de {diaCurto(dia)}
        </h1>
      </header>
      <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
        Esse dia fechou sozinho. Dá para escrever o que você fez até o fim de hoje.
      </p>
      <textarea
        className={ui.campo}
        value={texto}
        maxLength={2000}
        aria-label="Done-list de ontem"
        placeholder="Uma coisa por linha"
        onChange={(e) => {
          setTexto(e.target.value);
          setSalvo(false);
        }}
      />
      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}
      {salvo ? (
        <p role="status" className="t-label" style={{ margin: 0 }}>
          Done-list salva.
        </p>
      ) : null}
      <button
        type="button"
        className={juntar(ui.botao, ui.largo)}
        disabled={pendente}
        onClick={salvar}
      >
        Salvar
      </button>
      <Link href="/" className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}>
        Voltar pro Hoje
      </Link>
    </div>
  );
}
