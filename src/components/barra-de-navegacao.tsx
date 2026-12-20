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
        <path d="M12 3v5" {...tracado} />
        <path d="m5.2 8.2 1.4 1.4" {...tracado} />
        <path d="m18.8 8.2-1.4 1.4" {...tracado} />
        <path d="M2.5 18h2.5" {...tracado} />
        <path d="M19 18h2.5" {...tracado} />
        <path d="M7.5 18a4.5 4.5 0 0 1 9 0" {...tracado} />
        <path d="M3 21.5h18" {...tracado} />
      </>
    ),
  },
  {
    href: "/trilha",
    nome: "Trilha",
    icone: (
      <>
        <path d="m3 20 6.5-11 4 6.5L16 12l5 8z" {...tracado} />
        <path d="M9.5 9V3.5l4 1.8-4 1.7" {...tracado} />
      </>
    ),
  },
  {
    href: "/rotina",
    nome: "Rotina",
    icone: (
      <>
        <path d="M8 2.5v4M16 2.5v4" {...tracado} />
        <rect x="3.5" y="4.5" width="17" height="16" rx="3" {...tracado} />
        <path d="M3.5 10h17" {...tracado} />
        <path d="m9 15.5 2 2 4-4" {...tracado} />
      </>
    ),
  },
  {
    href: "/corpo",
    nome: "Corpo",
    soComputador: true,
    icone: (
      <>
        <path
          d="M19.5 13.8c1.4-1.4 2.5-3 2.5-5.3A5.4 5.4 0 0 0 16.6 3c-1.8 0-3 .6-4.6 2.2C10.4 3.6 9.200 3 7.400 3A5.400 5.400 0 0 0 2 8.500c0 2.300 1.100 3.900 2.500 5.300L12 21.500z"
          {...tracado}
        />
        <path d="M3 12h5.500l1-2 2.500 5 2-7 1.500 4H21" {...tracado} />
      </>
    ),
  },
  {
    href: "/bolso",
    nome: "Bolso",
    icone: (
      <>
        <path
          d="M19 7V4.500a1 1 0 0 0-1-1H5.500a2 2 0 0 0 0 4H19a1 1 0 0 1 1 1V11"
          {...tracado}
        />
        <path
          d="M3.500 5.500V18a2.500 2.500 0 0 0 2.500 2.500h12.500a1.500 1.500 0 0 0 1.500-1.500v-3"
          {...tracado}
        />
        <path
          d="M20 11h-2.500a2 2 0 0 0 0 4H20a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1z"
          {...tracado}
        />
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
