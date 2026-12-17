"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import styles from "./ui.module.css";

export const juntar = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ");

export function Voltar({ para, rotulo = "Voltar" }: { para?: string; rotulo?: string }) {
  const router = useRouter();
  const seta = (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M15 5l-7 7 7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
  if (para) {
    return (
      <Link href={para} className={styles.voltar} aria-label={rotulo}>
        {seta}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={juntar(styles.voltar, styles.icone)}
      aria-label={rotulo}
      onClick={() => router.back()}
    >
      {seta}
    </button>
  );
}

export function Interruptor({
  ligado,
  aoMudar,
  rotulo,
  desabilitado,
}: {
  ligado: boolean;
  aoMudar: (novo: boolean) => void;
  rotulo: string;
  desabilitado?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      disabled={desabilitado}
      onClick={() => aoMudar(!ligado)}
      className={juntar(styles.interruptor, ligado && styles.interruptorLigado)}
    />
  );
}

export function Chip({
  ativo,
  children,
  aoTocar,
  rotulo,
}: {
  ativo: boolean;
  children: ReactNode;
  aoTocar: () => void;
  rotulo?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={rotulo}
      onClick={aoTocar}
      className={juntar(styles.chip, ativo && styles.chipAtivo)}
    >
      {children}
    </button>
  );
}

export function Passo({
  valor,
  texto,
  aoMudar,
  rotuloMenos,
  rotuloMais,
  minimo,
  maximo,
  passo,
}: {
  valor: number;
  texto: string;
  aoMudar: (novo: number) => void;
  rotuloMenos: string;
  rotuloMais: string;
  minimo: number;
  maximo: number;
  passo: number;
}) {
  return (
    <span className={styles.passo}>
      <button
        type="button"
        className={styles.passoBotao}
        aria-label={rotuloMenos}
        disabled={valor - passo < minimo}
        onClick={() => aoMudar(Math.max(minimo, valor - passo))}
      >
        −
      </button>
      <span className={juntar("t-body-strong", styles.passoValor)} aria-live="polite">
        {texto}
      </span>
      <button
        type="button"
        className={styles.passoBotao}
        aria-label={rotuloMais}
        disabled={valor + passo > maximo}
        onClick={() => aoMudar(Math.min(maximo, valor + passo))}
      >
        +
      </button>
    </span>
  );
}

export const DIAS_CURTOS = ["D", "S", "T", "Q", "Q", "S", "S"];
export const DIAS_NOMES = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
];
/** Ordem de exibição: segunda a domingo. */
export const ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];
