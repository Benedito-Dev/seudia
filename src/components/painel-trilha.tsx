"use client";

import Link from "next/link";
import type { ItemDaTrilha } from "@/server/trilha";
import { AREAS_ORDEM } from "@/lib/rules/areas";
import { juntar } from "./comum";
import ui from "./ui.module.css";
import styles from "./painel-trilha.module.css";

type Props = {
  ativos: ItemDaTrilha[];
  proximo: ItemDaTrilha | null;
  biblioteca: ItemDaTrilha[];
  progresso: number;
  diasRestantes: number;
  total: number;
};

const ROTULO_STATUS: Record<string, string> = {
  proximo: "próximo",
  fila: "na fila",
  pausado: "pausado",
};

export function PainelTrilha({
  ativos,
  proximo,
  biblioteca,
  progresso,
  diasRestantes,
  total,
}: Props) {
  const grupos = AREAS_ORDEM.map((area) => ({
    area,
    itens: biblioteca.filter((b) => (b.area ?? "Produtividade") === area),
  })).filter((g) => g.itens.length > 0);

  const iconeCheck = (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );

  return (
    <div className={`${ui.pagina} ${styles.grade}`}>
      <header className={ui.rotulo}>
        <span className="t-label">
          Nível 1 · {ativos.length}{" "}
          {ativos.length === 1 ? "hábito ativo" : "hábitos ativos"}
        </span>
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          Sua trilha
        </h1>
      </header>

      <div className={styles.coluna}>
        <section className={ui.cartao} aria-labelledby="t-ativos">
          <h2 id="t-ativos" className="t-overline" style={{ margin: 0 }}>
            ATIVOS
          </h2>
          <ul className={styles.lista}>
            {ativos.map((h) => (
              <li key={h.id}>
                <Link href={`/trilha/${h.id}`} className={styles.linha}>
                  <span className={`${styles.icone} ${styles.iconeOk}`}>
                    {iconeCheck}
                  </span>
                  <span className={styles.linhaTextos}>
                    <strong className="t-body-strong">{h.nome}</strong>
                    <span className="t-label">
                      {h.sequencia > 0
                        ? `Firme há ${h.sequencia} ${h.sequencia === 1 ? "dia" : "dias"}`
                        : "Ainda sem sequência"}
                    </span>
                  </span>
                  {h.sequencia > 0 ? (
                    <span className={styles.sequencia}>{h.sequencia}d</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className={styles.coluna}>
        {proximo ? (
          <section className={styles.destrave} aria-labelledby="t-destrave">
            <div className={styles.destraveTopo}>
              <span id="t-destrave" className={juntar("t-micro", styles.destraveRotulo)}>
                PRÓXIMO A DESTRAVAR ·{" "}
                {diasRestantes === 0
                  ? "AMANHÃ"
                  : `EM ${diasRestantes} ${diasRestantes === 1 ? "DIA" : "DIAS"}`}
              </span>
              <span className={styles.cadeado}>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="5" y="11" width="14" height="9" rx="2.5" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                Bloqueado
              </span>
            </div>
            <div className={styles.destraveLinha}>
              <span className={`${styles.icone} ${styles.iconeSol}`}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
                  <path d="M5 17a3 3 0 0 1 3-3h11" />
                </svg>
              </span>
              <Link href={`/trilha/${proximo.id}`} className={styles.destraveNome}>
                {proximo.nome}
              </Link>
              <Link href={`/trilha/${proximo.id}`} className={styles.trocar}>
                Trocar
              </Link>
            </div>
            <div
              className={styles.segmentos}
              role="img"
              aria-label={`${progresso} de ${total} dias seguidos`}
            >
              {Array.from({ length: total }, (_, i) => (
                <span
                  key={i}
                  className={juntar(
                    styles.segmento,
                    i < progresso && styles.segmentoCheio,
                  )}
                />
              ))}
            </div>
            <p className="t-label" style={{ margin: 0 }}>
              {progresso} de {total} dias seguidos com todos os hábitos ativos. Falhou um,
              a contagem recomeça.
            </p>
          </section>
        ) : null}

        <section aria-labelledby="t-biblioteca" className={ui.cartao}>
          <h2 id="t-biblioteca" className="t-overline" style={{ margin: 0 }}>
            BIBLIOTECA
          </h2>
          {grupos.length === 0 ? (
            <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
              Nada na biblioteca por enquanto.
            </p>
          ) : null}
          {grupos.map((g) => (
            <div key={g.area} className={styles.grupo}>
              <h3 className="t-label" style={{ margin: 0 }}>
                {g.area}
              </h3>
              <ul className={styles.itens}>
                {g.itens.map((h) => (
                  <li key={h.id}>
                    <Link href={`/trilha/${h.id}`} className={styles.item}>
                      <span style={{ flex: 1 }}>{h.nome}</span>
                      {ROTULO_STATUS[h.status] ? (
                        <span className={styles.tag}>
                          {h.status === "fila" && h.posicao
                            ? `na fila · ${h.posicao}`
                            : ROTULO_STATUS[h.status]}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
