"use client";

import { useState } from "react";
import styles from "./entrar.module.css";

type Props = {
  nome: string;
  rotulo: string;
  tipo?: "text" | "email" | "senha";
  autoComplete?: string;
  placeholder?: string;
  autoFocus?: boolean;
  invalido?: boolean;
  descricao?: string;
  inputMode?: "numeric" | "text" | "email";
  maxLength?: number;
  valorInicial?: string;
  somenteLeitura?: boolean;
  classeDoCampo?: string;
};

/** Campo no mesmo estilo da tela de entrada, sem os ícones. */
export function Campo({
  nome,
  rotulo,
  tipo = "text",
  autoComplete,
  placeholder,
  autoFocus,
  invalido,
  descricao,
  inputMode,
  maxLength,
  valorInicial,
  somenteLeitura,
  classeDoCampo,
}: Props) {
  const [visivel, setVisivel] = useState(false);
  const ehSenha = tipo === "senha";
  return (
    <label className={styles.campo}>
      <span className="t-label">{rotulo}</span>
      <span className={styles.caixa}>
        <input
          name={nome}
          type={ehSenha ? (visivel ? "text" : "password") : tipo}
          autoComplete={autoComplete}
          required
          autoFocus={autoFocus}
          inputMode={inputMode}
          maxLength={maxLength}
          defaultValue={valorInicial}
          readOnly={somenteLeitura}
          placeholder={placeholder}
          className={classeDoCampo ? `${styles.input} ${classeDoCampo}` : styles.input}
          style={{ paddingLeft: 16 }}
          aria-invalid={invalido ? true : undefined}
          aria-describedby={descricao ? `d-${nome}` : undefined}
        />
        {ehSenha ? (
          <button
            type="button"
            className={styles.olho}
            onClick={() => setVisivel((v) => !v)}
            aria-label={visivel ? "Esconder o que digitei" : "Mostrar o que digitei"}
            aria-pressed={visivel}
          >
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
              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
              <circle cx="12" cy="12" r="3" />
              {visivel ? <path d="M4 4l16 16" /> : null}
            </svg>
          </button>
        ) : null}
      </span>
      {descricao ? (
        <span id={`d-${nome}`} className="t-label" style={{ color: "var(--muted)" }}>
          {descricao}
        </span>
      ) : null}
    </label>
  );
}
