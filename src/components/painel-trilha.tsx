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

  return (
    <div className={ui.pagina}>
      <header className={ui.rotulo}>
        <span className="t-label">
          Nível 1 · {ativos.length}{" "}
          {ativos.length === 1 ? "hábito ativo" : "hábitos ativos"}
        </span>
        <h1 className="t-title" style={{ margin: 0 }}>
          Sua trilha
        </h1>
      </header>

      {proximo ? (
        <section className={styles.destrave} aria-labelledby="t-destrave">
          <span id="t-destrave" className={juntar("t-micro", styles.destraveRotulo)}>
            PRÓXIMO DESTRAVE ·{" "}
            {diasRestantes === 0
              ? "AMANHÃ"
              : `EM ${diasRestantes} ${diasRestantes === 1 ? "DIA" : "DIAS"}`}
          </span>
          <div className={ui.topo}>
            <Link href={`/trilha/${proximo.id}`} className={styles.destraveNome}>
              {proximo.nome}
            </Link>
            <Link href={`/trilha/${proximo.id}`} className={styles.trocar}>
              Trocar
            </Link>
          </div>
        </section>
      ) : null}

      <section className={ui.cartao} aria-labelledby="t-semana">
        <h2 id="t-semana" className="t-overline" style={{ margin: 0 }}>
          DIAS FIRMES SEGUIDOS
        </h2>
        <div
          className={styles.segmentos}
          role="img"
          aria-label={`${progresso} de ${total} dias seguidos`}
        >
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={juntar(styles.segmento, i < progresso && styles.segmentoCheio)}
            />
          ))}
        </div>
        <p className="t-label" style={{ margin: 0 }}>
          {progresso} de {total} dias seguidos com todos os hábitos ativos. Falhou um, a
          contagem recomeça.
        </p>
      </section>

      <section aria-labelledby="t-ativos" className={ui.rotulo}>
        <h2 id="t-ativos" className="t-overline" style={{ margin: 0 }}>
          ATIVOS
        </h2>
        <ul className={ui.lista} style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {ativos.map((h) => (
            <li key={h.id}>
              <Link href={`/trilha/${h.id}`} className={styles.linha}>
                <span className="t-body-strong" style={{ flex: 1 }}>
                  {h.nome}
                </span>
                {h.sequencia > 0 ? <span className="t-label">{h.sequencia}d</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="t-biblioteca" className={ui.rotulo}>
        <h2 id="t-biblioteca" className="t-overline" style={{ margin: 0 }}>
          BIBLIOTECA
        </h2>
        {grupos.length === 0 ? (
          <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
            Nada na biblioteca por enquanto.
          </p>
        ) : null}
        {grupos.map((g) => (
          <div key={g.area} className={ui.rotulo}>
            <h3 className="t-label" style={{ margin: 0 }}>
              {g.area}
            </h3>
            <ul className={ui.lista} style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {g.itens.map((h) => (
                <li key={h.id}>
                  <Link href={`/trilha/${h.id}`} className={styles.linha}>
                    <span className="t-body" style={{ flex: 1 }}>
                      {h.nome}
                    </span>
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
  );
}
