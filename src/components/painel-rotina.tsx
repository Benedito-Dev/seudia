"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { alternarLembreteAcao } from "@/app/acoes/rotina";
import { diaDaSemanaDe, horaCurta } from "@/lib/rules/dia";
import type { BlocoDaRotina } from "@/server/rotina";
import { juntar } from "./comum";
import ui from "./ui.module.css";
import styles from "./painel-rotina.module.css";

const SIGLAS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const MESES = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
];

type Props = {
  hoje: string;
  minutos: number;
  semana: string[];
  semanaDoAno: number;
  mes: string;
  blocos: BlocoDaRotina[];
};

function subtitulo(b: BlocoDaRotina) {
  const faixa = `${horaCurta(b.inicio)} – ${horaCurta(b.fim)}`;
  if (b.tipo === "treino") return `${faixa} · série diária`;
  if (b.tipo === "fechar") return `${faixa} · done-list + relatório pro parceiro`;
  return faixa;
}

export function PainelRotina({ hoje, minutos, semana, semanaDoAno, mes, blocos }: Props) {
  const [dia, setDia] = useState(hoje);
  const [erro, setErro] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const [lista, aplicar] = useOptimistic(blocos, (atual, id: string) =>
    atual.map((b) =>
      b.id === id ? { ...b, lembrete: b.lembrete === null ? 0 : null } : b,
    ),
  );

  const ehHoje = dia === hoje;
  const diaSemana = diaDaSemanaDe(dia);
  const doDia = lista
    .filter((b) => b.dias.includes(diaSemana))
    .sort((a, b) => a.inicio - b.inicio);
  const [, mesDia, numero] = dia.split("-");

  function tocarSino(id: string) {
    setErro(null);
    iniciar(async () => {
      aplicar(id);
      const r = await alternarLembreteAcao(id);
      if (!r.ok) setErro(r.motivo);
    });
  }

  return (
    <div className={ui.pagina}>
      <header className={ui.rotulo}>
        <span className="t-label">
          {mes} · semana {semanaDoAno}
        </span>
        <h1 className="t-title" style={{ margin: 0 }}>
          Rotina
        </h1>
      </header>

      <div className={styles.semana} role="group" aria-label="Dia da semana">
        {semana.map((d) => {
          const ds = diaDaSemanaDe(d);
          const ativo = d === dia;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={ativo}
              aria-label={`${SIGLAS[ds]} ${d.slice(8)}${d === hoje ? ", hoje" : ""}`}
              onClick={() => setDia(d)}
              className={juntar(styles.diaBotao, ativo && styles.diaAtivo)}
            >
              <span className="t-micro">{SIGLAS[ds]}</span>
              <span className="t-body-strong">{Number(d.slice(8))}</span>
              {d === hoje ? (
                <span className={styles.pontoHoje} aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>

      <h2 className="t-overline" style={{ margin: 0 }}>
        {ehHoje
          ? `HOJE · ${horaCurta(minutos)}`
          : `${SIGLAS[diaSemana]} · ${Number(numero)} ${MESES[Number(mesDia) - 1]}`}
      </h2>

      {doDia.length === 0 ? (
        <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
          Nada marcado nesse dia.
        </p>
      ) : (
        <ul className={styles.linhas}>
          {doDia.map((b) => {
            const atual = ehHoje && minutos >= b.inicio && minutos < b.fim;
            const passou = ehHoje && minutos >= b.fim;
            return (
              <li key={b.id} className={styles.linha}>
                <span className={juntar("t-label", styles.hora)}>
                  {horaCurta(b.inicio)}
                </span>
                <div
                  className={juntar(
                    styles.bloco,
                    atual && styles.atual,
                    passou && styles.passou,
                  )}
                >
                  <Link href={`/rotina/${b.id}`} className={styles.textos}>
                    {atual ? (
                      <span className={juntar("t-micro", styles.rotuloAgora)}>
                        AGORA · faltam {b.fim - minutos} min
                      </span>
                    ) : null}
                    <span className="t-body-strong">{b.nome}</span>
                    <span className="t-label">{subtitulo(b)}</span>
                  </Link>
                  <button
                    type="button"
                    className={ui.icone}
                    aria-pressed={b.lembrete !== null}
                    aria-label={
                      b.lembrete !== null
                        ? `Desligar lembrete de ${b.nome}`
                        : `Ligar lembrete de ${b.nome}`
                    }
                    onClick={() => tocarSino(b.id)}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M6 17h12l-1.5-2v-4a4.5 4.5 0 10-9 0v4L6 17zM10 20h4"
                        fill={b.lembrete !== null ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}

      <Link href="/rotina/novo" className={ui.pontilhado}>
        + Novo bloco
      </Link>
    </div>
  );
}
