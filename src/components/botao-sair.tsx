"use client";

import { useRef, useState, useTransition } from "react";
import { sair } from "@/app/entrar/acoes";
import { juntar } from "./comum";
import { Simbolo } from "./simbolo";
import ui from "./ui.module.css";
import styles from "./botao-sair.module.css";

const DURACAO_MS = 1500;
// A tela de entrada lê esta marca e nasce do escuro, em vez de aparecer seca.
export const MARCA_SAIDA = "seudia_saiu";

/**
 * Botão Sair com despedida: a tela escurece, o sol desce e some.
 * Só depois a sessão é encerrada. Com "reduzir movimento" ligado, sai direto.
 */
export function BotaoSair({
  variante,
  classe,
}: {
  variante: "lateral" | "cartao";
  classe?: string;
}) {
  const [saindo, setSaindo] = useState(false);
  const [, iniciar] = useTransition();
  const travado = useRef(false);

  function sairComDespedida(e: React.FormEvent) {
    e.preventDefault();
    if (travado.current) return;
    travado.current = true;
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (semMovimento) {
      iniciar(() => sair());
      return;
    }
    setSaindo(true);
    try {
      sessionStorage.setItem(MARCA_SAIDA, "1");
    } catch {}
    window.setTimeout(() => iniciar(() => sair()), DURACAO_MS);
  }

  return (
    <>
      <form onSubmit={sairComDespedida} className={classe}>
        {variante === "lateral" ? (
          <button type="submit" aria-label="Sair">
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
              <path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10M15 8l4 4-4 4M19 12H9" />
            </svg>
            <span className="sairTexto">Sair</span>
          </button>
        ) : (
          <button
            type="submit"
            className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
          >
            Sair do Seu Dia
          </button>
        )}
      </form>

      {saindo ? (
        <div className={styles.cena} role="status" aria-label="Saindo">
          <div className={styles.horizonte} aria-hidden="true" />
          <div className={styles.sol} aria-hidden="true">
            <Simbolo tamanho={112} />
          </div>
          <p className={styles.texto}>Até amanhã</p>
        </div>
      ) : null}
    </>
  );
}
