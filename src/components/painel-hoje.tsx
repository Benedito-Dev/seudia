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
        <Simbolo />
        <span className="t-label" style={{ flex: 1 }}>
          {hoje.data}
        </span>
        <Link href="/ajustes" className={ui.icone} aria-label="Ajustes">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <circle
              cx="12"
              cy="12"
              r="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </Link>
        <AlternarTema />
      </header>

      <h1 className="t-greeting" style={{ margin: 0 }}>
        {hoje.saudacao}
      </h1>

      <AnelDoDia
        feitos={feitos}
        total={total}
        completo={completo}
        arco={arcoDoAnel(feitos, total)}
        legenda={hoje.fechado ? "dia fechado" : completo ? "tudo feito" : "hábitos hoje"}
      />

      <section className={styles.lista} aria-labelledby="titulo-habitos">
        <h2 id="titulo-habitos" className="t-overline" style={{ margin: 0 }}>
          Hábitos de hoje · toque pra marcar
        </h2>
        {habitos.map((h) => (
          <ItemDeHabito
            key={h.id}
            nome={h.nome}
            feito={h.feito}
            aoTocar={() => tocar(h.id, h.feito)}
            href={h.auto ? "/corpo" : undefined}
          />
        ))}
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
