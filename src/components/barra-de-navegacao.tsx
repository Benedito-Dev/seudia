"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode, ViewTransition } from "react";
import { Simbolo } from "./simbolo";
import styles from "./barra-de-navegacao.module.css";

const tracado = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
};

const ABAS: { href: string; nome: string; icone: ReactNode; soComputador?: boolean }[] = [
  {
    href: "/",
    nome: "Hoje",
    icone: (
      <>
        <circle cx="12" cy="12" r="8" {...tracado} strokeWidth={2} />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </>
    ),
  },
  {
    href: "/trilha",
    nome: "Trilha",
    icone: (
      <>
        <path d="M5 19c3 0 3-6 7-6s4-6 7-6" {...tracado} />
        <circle cx="5" cy="19" r="2" fill="currentColor" />
        <circle cx="19" cy="7" r="2" fill="currentColor" />
      </>
    ),
  },
  {
    href: "/rotina",
    nome: "Rotina",
    icone: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="3" {...tracado} />
        <path d="M4 10h16M9 3v4M15 3v4" {...tracado} />
      </>
    ),
  },
  {
    href: "/corpo",
    nome: "Corpo",
    soComputador: true,
    icone: (
      <>
        <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" {...tracado} />
      </>
    ),
  },
  {
    href: "/bolso",
    nome: "Bolso",
    icone: (
      <>
        <rect x="3.5" y="6" width="17" height="13" rx="3" {...tracado} />
        <path d="M15 12.5h2.5" {...tracado} />
      </>
    ),
  },
  {
    href: "/ajustes",
    nome: "Ajustes",
    soComputador: true,
    icone: (
      <>
        <path
          d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
          {...tracado}
        />
        <circle cx="12" cy="12" r="3" {...tracado} />
      </>
    ),
  },
];

function Barra({ caminho, rodape }: { caminho: string; rodape?: ReactNode }) {
  return (
    <nav aria-label="Principal" className={styles.barra}>
      <div className={styles.marca}>
        <Simbolo tamanho={30} />
        <span className={`t-logo ${styles.marcaNome}`} style={{ fontSize: 18 }}>
          Seu Dia
        </span>
      </div>
      {ABAS.map((aba) => {
        const ativa = aba.href === "/" ? caminho === "/" : caminho.startsWith(aba.href);
        return (
          <Link
            key={aba.href}
            href={aba.href}
            aria-current={ativa ? "page" : undefined}
            className={`${styles.aba} ${ativa ? styles.ativa : ""} ${aba.soComputador ? styles.soComputador : ""}`}
          >
            {ativa ? (
              <ViewTransition name="aba-ativa" share="desliza" default="none">
                <span className={styles.fundo} aria-hidden="true" />
              </ViewTransition>
            ) : null}
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              {aba.icone}
            </svg>
            <span className={styles.nome}>{aba.nome}</span>
          </Link>
        );
      })}
      {rodape ? <div className={styles.rodape}>{rodape}</div> : null}
    </nav>
  );
}

function BarraComCaminho({ rodape }: { rodape?: ReactNode }) {
  return <Barra caminho={usePathname()} rodape={rodape} />;
}

// Rotas com parâmetro (/rotina/abc) só conhecem o caminho na hora do pedido;
// até lá a barra aparece sem aba marcada, sem mudar de tamanho.
export function BarraDeNavegacao({ rodape }: { rodape?: ReactNode }) {
  return (
    <Suspense fallback={<Barra caminho="" rodape={rodape} />}>
      <BarraComCaminho rodape={rodape} />
    </Suspense>
  );
}
