"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import styles from "./barra-de-navegacao.module.css";

const tracado = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
};

const ABAS: { href: string; nome: string; icone: ReactNode }[] = [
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
    href: "/bolso",
    nome: "Bolso",
    icone: (
      <>
        <rect x="3.5" y="6" width="17" height="13" rx="3" {...tracado} />
        <path d="M15 12.5h2.5" {...tracado} />
      </>
    ),
  },
];

function Barra({ caminho }: { caminho: string }) {
  return (
    <nav aria-label="Principal" className={styles.barra}>
      {ABAS.map((aba) => {
        const ativa = aba.href === "/" ? caminho === "/" : caminho.startsWith(aba.href);
        return (
          <Link
            key={aba.href}
            href={aba.href}
            aria-current={ativa ? "page" : undefined}
            className={`${styles.aba} ${ativa ? styles.ativa : ""}`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              {aba.icone}
            </svg>
            {aba.nome}
          </Link>
        );
      })}
    </nav>
  );
}

function BarraComCaminho() {
  return <Barra caminho={usePathname()} />;
}

// Rotas com parâmetro (/rotina/abc) só conhecem o caminho na hora do pedido;
// até lá a barra aparece sem aba marcada, sem mudar de tamanho.
export function BarraDeNavegacao() {
  return (
    <Suspense fallback={<Barra caminho="" />}>
      <BarraComCaminho />
    </Suspense>
  );
}
