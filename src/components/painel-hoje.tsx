"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { marcarHabitoAcao } from "@/app/acoes/hoje";
import { arcoDoAnel, contagem } from "@/lib/rules/habitos";
import type { Hoje } from "@/server/hoje";
import { AlternarTema } from "./alternar-tema";
import { AnelDoDia } from "./anel-do-dia";
import { AtualizarSozinho } from "./atualizar-sozinho";
import { CardAgora } from "./card-agora";
import { ItemDeHabito } from "./item-de-habito";
import { Simbolo } from "./simbolo";
import ui from "./ui.module.css";
import styles from "./painel-hoje.module.css";

type Alteracao = { id: string; feito: boolean };

export function PainelHoje({ hoje }: { hoje: Hoje }) {
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  // O toque vale na hora; se o servidor falhar, o estado volta ao que está salvo.
  const [habitos, aplicar] = useOptimistic(hoje.habitos, (atual, a: Alteracao) =>
    atual.map((h) => (h.id === a.id ? { ...h, feito: a.feito } : h)),
  );
  const { feitos, total, completo } = contagem(
    habitos.map((h) => ({ id: h.id, done: h.feito })),
  );

  function tocar(id: string, feitoAgora: boolean) {
    setErro(null);
    iniciar(async () => {
      aplicar({ id, feito: !feitoAgora });
      const r = await marcarHabitoAcao(id, !feitoAgora);
      if (!r.ok) setErro("Não consegui salvar. Tente de novo.");
    });
  }

  return (
    <div className={styles.painel}>
      <AtualizarSozinho />

      <header className={styles.topo}>
        <span className={styles.simboloTopo}>
          <Simbolo />
        </span>
        <span className="t-label" style={{ flex: 1 }}>
          {hoje.data}
        </span>
        <Link
          href="/ajustes"
          className={`${ui.icone} ${styles.soCelular}`}
          aria-label="Ajustes"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </Link>
        <AlternarTema />
      </header>

      <h1 className="t-greeting" style={{ margin: 0 }}>
        {hoje.saudacao}
      </h1>

      <div className={styles.colunas}>
        <AnelDoDia
          feitos={feitos}
          total={total}
          completo={completo}
          arco={arcoDoAnel(feitos, total)}
          legenda={
            hoje.fechado ? "dia fechado" : completo ? "tudo feito" : "hábitos hoje"
          }
        />

        <section
          className={`${styles.lista} ${styles.colunaDireita}`}
          aria-labelledby="titulo-habitos"
        >
          <h2
            id="titulo-habitos"
            className="t-overline"
            style={{ margin: "0 0 var(--space-1)" }}
          >
            Hábitos de hoje<span className={styles.soCelular}> · toque pra marcar</span>
          </h2>
          <div className={styles.itens}>
            {habitos.map((h) => (
              <ItemDeHabito
                key={h.id}
                nome={h.nome}
                feito={h.feito}
                aoTocar={() => tocar(h.id, h.feito)}
                href={h.auto ? "/corpo" : undefined}
              />
            ))}
          </div>
          {erro ? (
            <p role="alert" className={`t-label ${styles.erro}`}>
              {erro}
            </p>
          ) : null}
        </section>

        <CardAgora agora={hoje.agora} />

        <Link href="/corpo" className={styles.atalho}>
          <span className="t-body-strong">Corpo</span>
          <span className="t-label">
            {hoje.corpo.treinoTotal > 0
              ? `Série ${hoje.corpo.treinoFeitos} de ${hoje.corpo.treinoTotal}`
              : "Série de treino"}
            {" · "}
            {hoje.corpo.refeicoes} {hoje.corpo.refeicoes === 1 ? "refeição" : "refeições"}
          </span>
        </Link>

        {hoje.doneListDeOntemPendente ? (
          <Link href="/fechar/ontem" className={styles.atalho}>
            <span className="t-body-strong">Done-list de ontem</span>
            <span className="t-label">
              Ontem fechou sozinho. Toque pra escrever o que fez.
            </span>
          </Link>
        ) : null}

        {hoje.convidarParaFechar || hoje.fechado ? (
          <Link
            href="/fechar"
            className={hoje.fechado ? styles.atalho : styles.atalhoDestaque}
          >
            <span className="t-body-strong">
              {hoje.fechado ? "Dia fechado" : "Fechar o dia"}
            </span>
            <span className="t-label">
              {hoje.fechado ? "Ver o resumo e o relatório" : "Faça a done-list e encerre"}
            </span>
          </Link>
        ) : null}
      </div>

      <Link href="/registro" className={styles.fab} aria-label="Registrar">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </Link>
    </div>
  );
}
