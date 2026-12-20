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
// Painel da semana (só no computador): faixa de horas mostrada e escala.
const SEMANA_INI = 6 * 60;
const SEMANA_FIM = 23 * 60;
const PX_POR_MIN = 34 / 60;

type Props = {
  hoje: string;
  minutos: number;
  semana: string[];
  semanaDoAno: number;
  mes: string;
  blocos: BlocoDaRotina[];
};

function duracao(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

function subtitulo(b: BlocoDaRotina) {
  const base = duracao(b.fim - b.inicio);
  if (b.tipo === "treino") return `${base} · série diária`;
  if (b.tipo === "fechar") return `${base} · done-list e relatório pro parceiro`;
  return base;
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
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          Rotina
        </h1>
      </header>

      <div className={styles.layout}>
        <div className={styles.principal}>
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

          <div className={styles.corpo}>
            {(() => {
              const ds = diaDaSemanaDe(dia);
              const eHoje = dia === hoje;
              const doDia = lista
                .filter((b) => b.dias.includes(ds))
                .sort((x, y) => x.inicio - y.inicio);
              return doDia.length === 0 ? (
                <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
                  Nada marcado nesse dia.
                </p>
              ) : (
                <ul className={styles.linhas} aria-label={`Blocos de ${SIGLAS[ds]}`}>
                  {doDia.map((b) => {
                    const atual = eHoje && minutos >= b.inicio && minutos < b.fim;
                    const passou = eHoje && minutos >= b.fim;
                    return (
                      <li key={b.id} className={styles.linha}>
                        <time className={styles.hora}>
                          <strong>{horaCurta(b.inicio)}</strong>
                          <span>{horaCurta(b.fim)}</span>
                        </time>
                        <span
                          className={juntar(
                            styles.barra,
                            b.tipo === "treino" && styles.barraTreino,
                            b.tipo === "fechar" && styles.barraFechar,
                            passou && styles.barraPassou,
                          )}
                          aria-hidden="true"
                        />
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
                            className={juntar(ui.icone, styles.sino)}
                            aria-pressed={b.lembrete !== null}
                            aria-label={
                              b.lembrete !== null
                                ? `Desligar lembrete de ${b.nome}`
                                : `Ligar lembrete de ${b.nome}`
                            }
                            onClick={() => tocarSino(b.id)}
                          >
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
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
              );
            })()}

            <Link
              href="/rotina/novo"
              className={ui.pontilhado}
              style={{ marginTop: "var(--space-4)" }}
            >
              + Novo bloco
            </Link>
          </div>

          {erro ? (
            <p role="alert" className={juntar("t-label", ui.erro)}>
              {erro}
            </p>
          ) : null}
        </div>

        <aside className={styles.visaoSemana} aria-label="Visão da semana">
          <h2 className="t-overline" style={{ margin: 0 }}>
            SEMANA INTEIRA
          </h2>
          <div className={styles.faixa}>
            <div className={styles.horas} aria-hidden="true">
              {Array.from({ length: (SEMANA_FIM - SEMANA_INI) / 120 + 1 }, (_, i) => (
                <span key={i} style={{ top: i * 120 * PX_POR_MIN }}>
                  {String((SEMANA_INI + i * 120) / 60).padStart(2, "0")}h
                </span>
              ))}
            </div>
            {semana.map((d) => {
              const ds = diaDaSemanaDe(d);
              return (
                <button
                  key={d}
                  type="button"
                  className={juntar(
                    styles.miniDia,
                    d === dia && styles.miniAtivo,
                    d === hoje && styles.miniHoje,
                  )}
                  aria-label={`Ver ${SIGLAS[ds]} ${Number(d.slice(8))}`}
                  onClick={() => setDia(d)}
                >
                  <span className={styles.miniCabeca}>
                    <span className="t-micro">{SIGLAS[ds]}</span>
                    <strong>{Number(d.slice(8))}</strong>
                  </span>
                  <span
                    className={styles.trilhaDoDia}
                    style={{ height: (SEMANA_FIM - SEMANA_INI) * PX_POR_MIN }}
                  >
                    {lista
                      .filter((b) => b.dias.includes(ds))
                      .map((b) => (
                        <i
                          key={b.id}
                          title={`${b.nome} · ${horaCurta(b.inicio)} – ${horaCurta(b.fim)}`}
                          className={juntar(
                            styles.miniBloco,
                            b.tipo === "treino" && styles.miniTreino,
                            b.tipo === "fechar" && styles.miniFechar,
                          )}
                          style={{
                            top:
                              (Math.max(b.inicio, SEMANA_INI) - SEMANA_INI) * PX_POR_MIN,
                            height: Math.max(
                              4,
                              (Math.min(b.fim, SEMANA_FIM) -
                                Math.max(b.inicio, SEMANA_INI)) *
                                PX_POR_MIN,
                            ),
                          }}
                        >
                          <span>{b.nome}</span>
                        </i>
                      ))}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
