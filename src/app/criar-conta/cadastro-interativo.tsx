"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Simbolo } from "@/components/simbolo";
import { Campo } from "../entrar/campo";
import entrar from "../entrar/entrar.module.css";
import styles from "../entrar/conta.module.css";
import {
  confirmarCadastro,
  pedirCodigoDeCadastro,
  reenviarCodigoDeCadastro,
} from "./acoes";

type Etapa = "dados" | "codigo" | "bemvindo";

export function CadastroInterativo() {
  const router = useRouter();
  const [etapa, setEtapa] = useState<Etapa>("dados");
  const [email, setEmail] = useState("");
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  // Depois da animação, vai para o painel.
  useEffect(() => {
    if (etapa !== "bemvindo") return;
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => router.replace("/"), reduzido ? 1200 : 3000);
    return () => window.clearTimeout(id);
  }, [etapa, router]);

  function enviarDados(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const emailDigitado = String(dados.get("email") ?? "");
    setErro(null);
    iniciar(async () => {
      const r = await pedirCodigoDeCadastro(
        emailDigitado,
        String(dados.get("senha") ?? ""),
      );
      if (!r.ok) return setErro(r.erro);
      setEmail(emailDigitado.trim().toLowerCase());
      setEtapa("codigo");
    });
  }

  function enviarCodigo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const codigo = String(new FormData(e.currentTarget).get("codigo") ?? "");
    setErro(null);
    setAviso(null);
    iniciar(async () => {
      const r = await confirmarCadastro(email, codigo);
      if (!r.ok) return setErro(r.erro);
      setNome(r.nome ?? "");
      setEtapa("bemvindo");
    });
  }

  function reenviar() {
    setErro(null);
    setAviso(null);
    iniciar(async () => {
      const r = await reenviarCodigoDeCadastro(email);
      if (!r.ok) return setErro(r.erro);
      setAviso("Enviamos um código novo.");
    });
  }

  if (etapa === "bemvindo") {
    return (
      <main className={styles.boasVindas} aria-live="polite">
        <div className={styles.brilho} aria-hidden />
        <div className={styles.janela}>
          <span className={styles.sol}>
            <Simbolo tamanho={168} />
          </span>
        </div>
        <div className={styles.horizonte} aria-hidden />
        <p className={`t-label ${styles.bemVindo}`}>Bem-vindo</p>
        <h1 className={`t-greeting ${styles.nome}`}>{nome}</h1>
      </main>
    );
  }

  return (
    <main className={styles.pagina}>
      <div className={styles.cartao}>
        <div className={styles.marca}>
          <Simbolo tamanho={34} />
          <span className="t-logo">Seu Dia</span>
        </div>

        {etapa === "dados" ? (
          <>
            <div className={entrar.titulos}>
              <h1 className="t-greeting" style={{ margin: 0 }}>
                Criar conta
              </h1>
              <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
                Enviamos um código para confirmar seu e-mail.
              </p>
            </div>
            <form onSubmit={enviarDados} className={entrar.form}>
              <Campo
                nome="email"
                rotulo="E-mail"
                tipo="email"
                autoComplete="email"
                placeholder="voce@email.com"
                autoFocus
                invalido={!!erro}
              />
              <Campo
                nome="senha"
                rotulo="Senha"
                tipo="senha"
                autoComplete="new-password"
                descricao="Pelo menos 10 caracteres."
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
            <div className={styles.links}>
              <Link href="/entrar" className={`t-label ${styles.link}`}>
                Já tenho conta
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className={entrar.titulos}>
              <h1 className="t-greeting" style={{ margin: 0 }}>
                Digite o código
              </h1>
              <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
                Se o e-mail estiver certo, enviamos 6 números para {email}. O código vale
                10 minutos.
              </p>
            </div>
            <form onSubmit={enviarCodigo} className={entrar.form}>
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
              {erro ? (
                <p role="alert" className={`t-label ${entrar.erro}`}>
                  {erro}
                </p>
              ) : null}
              {aviso ? (
                <p role="status" className="t-label" style={{ color: "var(--muted)" }}>
                  {aviso}
                </p>
              ) : null}
              <button type="submit" disabled={pendente} className={entrar.botao}>
                {pendente ? "Confirmando" : "Confirmar"}
              </button>
            </form>
            <div className={styles.links}>
              <button
                type="button"
                onClick={reenviar}
                disabled={pendente}
                className={`t-label ${styles.link} ${styles.secundario}`}
              >
                Enviar outro código
              </button>
              <button
                type="button"
                onClick={() => {
                  setErro(null);
                  setAviso(null);
                  setEtapa("dados");
                }}
                className={`t-label ${styles.link} ${styles.secundario}`}
              >
                Trocar o e-mail
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
