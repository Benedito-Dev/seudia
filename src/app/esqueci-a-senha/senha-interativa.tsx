"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Simbolo } from "@/components/simbolo";
import { Campo } from "../entrar/campo";
import entrar from "../entrar/entrar.module.css";
import styles from "../entrar/conta.module.css";
import { pedirCodigoDeSenha, trocarSenha } from "./acoes";

export function SenhaInterativa() {
  const router = useRouter();
  const [etapa, setEtapa] = useState<"email" | "codigo">("email");
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function pedir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const digitado = String(new FormData(e.currentTarget).get("email") ?? "");
    setErro(null);
    iniciar(async () => {
      const r = await pedirCodigoDeSenha(digitado);
      if (!r.ok) return setErro(r.erro);
      setEmail(digitado.trim().toLowerCase());
      setEtapa("codigo");
    });
  }

  function trocar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setErro(null);
    iniciar(async () => {
      const r = await trocarSenha(
        email,
        String(d.get("codigo") ?? ""),
        String(d.get("senha") ?? ""),
        String(d.get("confirmacao") ?? ""),
      );
      if (!r.ok) return setErro(r.erro);
      router.replace("/entrar");
    });
  }

  return (
    <main className={styles.pagina}>
      <div className={styles.cartao}>
        <div className={styles.marca}>
          <Simbolo tamanho={34} />
          <span className="t-logo">Seu Dia</span>
        </div>
        <div className={entrar.titulos}>
          <h1 className="t-greeting" style={{ margin: 0 }}>
            Esqueci a senha
          </h1>
          <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
            {etapa === "email"
              ? "Enviamos um código para o seu e-mail."
              : `Se esse e-mail tiver conta, enviamos 6 números para ${email}.`}
          </p>
        </div>

        {etapa === "email" ? (
          <form onSubmit={pedir} className={entrar.form}>
            <Campo
              nome="email"
              rotulo="E-mail"
              tipo="email"
              autoComplete="email"
              placeholder="voce@email.com"
              autoFocus
              invalido={!!erro}
            />
            {erro ? (
              <p role="alert" className={`t-label ${entrar.erro}`}>
                {erro}
              </p>
            ) : null}
            <button type="submit" disabled={pendente} className={entrar.botao}>
              {pendente ? "Enviando" : "Enviar código"}
            </button>
          </form>
        ) : (
          <form onSubmit={trocar} className={entrar.form}>
            <Campo
              nome="codigo"
              rotulo="Código"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="000000"
              autoFocus
              invalido={!!erro}
              classeDoCampo={styles.codigo}
            />
            <Campo
              nome="senha"
              rotulo="Nova senha"
              tipo="senha"
              autoComplete="new-password"
              descricao="Pelo menos 10 caracteres."
              invalido={!!erro}
            />
            <Campo
              nome="confirmacao"
              rotulo="Repita a nova senha"
              tipo="senha"
              autoComplete="new-password"
              invalido={!!erro}
            />
            {erro ? (
              <p role="alert" className={`t-label ${entrar.erro}`}>
                {erro}
              </p>
            ) : null}
            <button type="submit" disabled={pendente} className={entrar.botao}>
              {pendente ? "Salvando" : "Salvar nova senha"}
            </button>
          </form>
        )}

        <div className={styles.links}>
          <Link href="/entrar" className={`t-label ${styles.link}`}>
            Voltar para entrar
          </Link>
        </div>
      </div>
    </main>
  );
}
