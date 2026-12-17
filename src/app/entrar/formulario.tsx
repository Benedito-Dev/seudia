"use client";

import { useActionState } from "react";
import { entrar, type EstadoEntrar } from "./acoes";
import styles from "./entrar.module.css";

const inicial: EstadoEntrar = { erro: null };

export function FormularioEntrar() {
  const [estado, acao, pendente] = useActionState(entrar, inicial);

  return (
    <form action={acao} className={styles.form}>
      <label className={styles.campo}>
        <span className="t-label">Senha</span>
        <input
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          className={styles.input}
          aria-invalid={estado.erro ? true : undefined}
          aria-describedby={estado.erro ? "erro-senha" : undefined}
        />
      </label>
      {estado.erro ? (
        <p id="erro-senha" role="alert" className={`t-label ${styles.erro}`}>
          {estado.erro}
        </p>
      ) : null}
      <button type="submit" disabled={pendente} className={styles.botao}>
        {pendente ? "Entrando" : "Entrar"}
      </button>
    </form>
  );
}
