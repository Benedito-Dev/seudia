"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ajustarMetaAcao,
  colocarNaFilaAcao,
  definirProximoAcao,
  tirarDaFilaAcao,
} from "@/app/acoes/trilha";
import { Passo, Voltar, juntar } from "./comum";
import ui from "./ui.module.css";

type Habito = {
  id: string;
  nome: string;
  area: string | null;
  descricao: string | null;
  status: "biblioteca" | "fila" | "proximo" | "ativo" | "pausado";
  posicao: number | null;
  frequencia: "diaria" | "semanal";
  porSemana: number | null;
  medida: "feito" | "quantidade" | "minutos";
  meta: number | null;
  unidade: string | null;
  auto: "treino" | "agua" | null;
};

const STATUS = {
  biblioteca: "Biblioteca",
  fila: "Na fila",
  proximo: "Próximo destrave",
  ativo: "Ativo",
  pausado: "Pausado",
} as const;

function comoConta(h: Habito) {
  if (h.auto === "treino") return "Conta sozinho quando você termina a série em Corpo.";
  if (h.auto === "agua") return "Conta sozinho quando você bate a meta de água em Corpo.";
  if (h.medida === "minutos") return "Você marca como feito em Hoje.";
  return "Você marca como feito em Hoje.";
}

export function DetalheDoHabito({ habito: h }: { habito: Habito }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [meta, setMeta] = useState(h.meta ?? 0);
  const [aviso, setAviso] = useState<string | null>(null);

  function rodar(fn: () => Promise<{ ok: boolean; motivo?: string }>, ok: string) {
    setErro(null);
    setAviso(null);
    iniciar(async () => {
      const r = await fn();
      if (!r.ok) setErro(r.motivo ?? "Não consegui salvar. Tente de novo.");
      else setAviso(ok);
    });
  }

  const podeMeta = h.medida === "minutos" && !h.auto && h.status !== "pausado";

  return (
    <div className={`${ui.pagina} ${ui.estreita}`}>
      <header className={ui.topo}>
        <Voltar para="/trilha" rotulo="Voltar para a Trilha" />
        <span className="t-label">
          {h.area ?? "Sem área"} · {STATUS[h.status]}
        </span>
      </header>

      <div className={ui.rotulo}>
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          {h.nome}
        </h1>
        {h.descricao ? (
          <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
            {h.descricao}
          </p>
        ) : null}
      </div>

      <section className={ui.cartao} aria-label="Detalhes">
        <div className={ui.linhaCampo}>
          <span className="t-body">Frequência</span>
          <span className="t-body-strong">
            {h.frequencia === "diaria" ? "Diária" : `${h.porSemana}x por semana`}
          </span>
        </div>
        {h.medida === "minutos" && h.meta ? (
          <div className={ui.linhaCampo}>
            <span className="t-body">Meta</span>
            {podeMeta ? (
              <Passo
                valor={meta}
                texto={`${meta} min`}
                minimo={1}
                maximo={240}
                passo={1}
                rotuloMenos="Menos um minuto"
                rotuloMais="Mais um minuto"
                aoMudar={(v) => {
                  setMeta(v);
                  rodar(() => ajustarMetaAcao(h.id, v), "Meta salva.");
                }}
              />
            ) : (
              <span className="t-body-strong">{h.meta} min</span>
            )}
          </div>
        ) : null}
        {h.medida === "quantidade" && h.meta ? (
          <div className={ui.linhaCampo}>
            <span className="t-body">Meta</span>
            <span className="t-body-strong">
              {h.meta} {h.unidade ?? ""}
            </span>
          </div>
        ) : null}
        <div className={ui.linhaCampo}>
          <span className="t-body">Como conta</span>
          <span className="t-label" style={{ textAlign: "right", maxWidth: "60%" }}>
            {comoConta(h)}
          </span>
        </div>
      </section>

      {h.status === "proximo" ? (
        <div className={juntar(ui.cartao, ui.cartaoVerde)}>
          <p className="t-body-strong" style={{ margin: 0 }}>
            É o seu próximo destrave
          </p>
          <Link href="/trilha" className={juntar(ui.botao, ui.largo)}>
            Ver na Trilha
          </Link>
          <button
            type="button"
            className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
            disabled={pendente}
            onClick={() =>
              rodar(() => tirarDaFilaAcao(h.id), "Voltou para a biblioteca.")
            }
          >
            Tirar do próximo
          </button>
        </div>
      ) : null}

      {h.status === "biblioteca" || h.status === "fila" ? (
        <div className={ui.lista}>
          <button
            type="button"
            className={juntar(ui.botao, ui.largo)}
            disabled={pendente}
            onClick={() =>
              rodar(() => definirProximoAcao(h.id), "Agora é o próximo destrave.")
            }
          >
            Definir como próximo destrave
          </button>
          {h.status === "biblioteca" ? (
            <button
              type="button"
              className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
              disabled={pendente}
              onClick={() => rodar(() => colocarNaFilaAcao(h.id), "Entrou na fila.")}
            >
              Colocar na fila
            </button>
          ) : (
            <button
              type="button"
              className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
              disabled={pendente}
              onClick={() => rodar(() => tirarDaFilaAcao(h.id), "Saiu da fila.")}
            >
              Na fila · Nº {h.posicao} (toque pra tirar)
            </button>
          )}
          <p className="t-label" style={{ margin: 0 }}>
            Trocar o próximo não zera a contagem dos dias seguidos.
          </p>
        </div>
      ) : null}

      {aviso ? (
        <p role="status" className="t-label" style={{ margin: 0 }}>
          {aviso}
        </p>
      ) : null}
      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}
    </div>
  );
}
