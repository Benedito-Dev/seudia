"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import Link from "next/link";
import { Simbolo } from "@/components/simbolo";
import { MARCA_SAIDA } from "@/components/botao-sair";
import { entrar, type EstadoEntrar } from "./acoes";
import styles from "./entrar.module.css";

const inicial: EstadoEntrar = { erro: null };

// A marca de "acabei de sair" é lida uma vez e guardada, para a tela não piscar
// quando a marca é apagada logo depois.
let saiuAgora: boolean | null = null;
function lerSaida(): boolean {
  if (saiuAgora === null) {
    try {
      saiuAgora = sessionStorage.getItem(MARCA_SAIDA) === "1";
    } catch {
      saiuAgora = false;
    }
  }
  return saiuAgora;
}
const semAssinatura = () => () => {};

const FRASES = [
  "Um hábito de cada vez.",
  "Constância vale mais que pressa.",
  "Hoje conta.",
  "Faça o próximo bloco.",
  "Cuide do corpo, o resto acompanha.",
  "Feito é melhor que perfeito.",
  "Pequenos passos, todo dia.",
  "O dia rende quando começa com calma.",
  "Sem pressa, sem pausa.",
  "Você só precisa começar.",
];

// A hora vem do aparelho, não do servidor: no servidor não se sabe onde você está.
// O servidor entrega "" e o navegador troca pelo horário assim que carrega.
function assinar(aviso: () => void) {
  const id = window.setInterval(aviso, 60_000);
  return () => window.clearInterval(id);
}

function agoraDoAparelho(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}-${d.getMinutes()}`;
}

type Momento = {
  periodo: "manha" | "tarde" | "noite";
  saudacao: string;
  data: string;
  frase: string;
  /** Posição do sol no céu: 0 = nascendo, 1 = se pondo; null = sol abaixo do horizonte. */
  sol: number | null;
};

function lerMomento(marca: string): Momento {
  if (!marca)
    return { periodo: "manha", saudacao: "Olá", data: "", frase: FRASES[0], sol: null };
  const [ano, mes, dia, hora, minuto] = marca.split("-").map(Number);
  const d = new Date(ano, mes, dia);
  const diaDoAno = Math.floor((d.getTime() - new Date(ano, 0, 0).getTime()) / 86_400_000);
  const texto = d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const t = hora + minuto / 60;
  const periodo = t >= 5 && t < 12 ? "manha" : t >= 12 && t < 18 ? "tarde" : "noite";
  return {
    periodo,
    saudacao:
      hora < 5
        ? "Boa noite"
        : hora < 12
          ? "Bom dia"
          : hora < 18
            ? "Boa tarde"
            : "Boa noite",
    data: texto.charAt(0).toUpperCase() + texto.slice(1),
    frase: FRASES[diaDoAno % FRASES.length],
    sol: t >= 5 && t <= 19 ? (t - 5) / 14 : null,
  };
}

export function EntrarInterativo() {
  const [estado, acao, pendente] = useActionState(entrar, inicial);
  const [visivel, setVisivel] = useState(false);
  // O e-mail fica guardado aqui: o formulário limpa os campos depois de cada envio,
  // mas só a senha deve ser apagada quando o login falha.
  const [email, setEmail] = useState("");
  const senhaRef = useRef<HTMLInputElement>(null);
  // Veio de "Sair"? Então a tela nasce do escuro, em continuidade com a despedida.
  const veioDeSair = useSyncExternalStore(semAssinatura, lerSaida, () => false);
  const [veuTerminou, setVeuTerminou] = useState(false);
  const veu = veioDeSair && !veuTerminou;
  useEffect(
    () => () => {
      saiuAgora = null;
    },
    [],
  );
  useEffect(() => {
    if (estado.erro) senhaRef.current?.focus();
  }, [estado]);
  const marca = useSyncExternalStore(assinar, agoraDoAparelho, () => "");
  const momento = lerMomento(marca);

  // Posição do sol no céu: sobe até o meio-dia e desce de tarde.
  const p = momento.sol ?? 0.5;
  // O sol anda por uma meia elipse: "--x" e "--y" são a posição dentro da órbita.
  const ang = Math.PI * p;
  const sol = {
    "--x": `${50 - 50 * Math.cos(ang)}%`,
    "--y": momento.sol === null ? "135%" : `${100 - 100 * Math.sin(ang)}%`,
  } as CSSProperties;

  return (
    <main className={styles.tela}>
      {veu ? (
        <div
          className={styles.veu}
          aria-hidden="true"
          onAnimationEnd={() => {
            try {
              sessionStorage.removeItem(MARCA_SAIDA);
            } catch {}
            setVeuTerminou(true);
          }}
        />
      ) : null}
      <section className={styles.esquerda}>
        <div className={styles.marca}>
          <Simbolo tamanho={34} />
          <span className="t-logo">Seu Dia</span>
        </div>

        <div className={styles.centro}>
          <div className={styles.titulos}>
            <h1 className="t-greeting" style={{ margin: 0 }}>
              Entrar
            </h1>
            <p className="t-body" style={{ margin: 0, color: "var(--muted)" }}>
              Seu dia começa aqui.
            </p>
          </div>

          <form action={acao} className={styles.form}>
            <label className={styles.campo}>
              <span className="t-label">E-mail</span>
              <span className={styles.caixa}>
                <svg
                  className={styles.cadeado}
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
                  <path d="M4 8l8 5.5L20 8" />
                </svg>
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@email.com"
                  className={styles.input}
                  aria-invalid={estado.erro ? true : undefined}
                />
              </span>
            </label>

            <label className={styles.campo}>
              <span className="t-label">Senha</span>
              <span className={styles.caixa}>
                <svg
                  className={styles.cadeado}
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="5" y="11" width="14" height="9" rx="2.5" />
                  <path d="M8 11V8a4 4 0 018 0v3" />
                </svg>
                <input
                  ref={senhaRef}
                  name="senha"
                  type={visivel ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Sua senha"
                  className={styles.input}
                  aria-invalid={estado.erro ? true : undefined}
                  aria-describedby={estado.erro ? "erro-senha" : undefined}
                />
                <button
                  type="button"
                  className={styles.olho}
                  onClick={() => setVisivel((v) => !v)}
                  aria-label={
                    visivel ? "Esconder o que digitei" : "Mostrar o que digitei"
                  }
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
              </span>
            </label>

            <div className={styles.linhaSenha}>
              <Link href="/esqueci-a-senha" className={`t-label ${styles.esqueci}`}>
                Esqueci a senha
              </Link>
            </div>

            {estado.erro ? (
              <p
                key={estado.erro}
                id="erro-senha"
                role="alert"
                className={`t-label ${styles.erro}`}
              >
                {estado.erro}
              </p>
            ) : null}

            <button type="submit" disabled={pendente} className={styles.botao}>
              {pendente ? (
                <>
                  Entrando
                  <span className={styles.bolinhas} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </>
              ) : (
                "Entrar"
              )}
            </button>
          </form>
          <p className={`t-label ${styles.semConta}`}>
            Ainda não tem conta?{" "}
            <Link href="/criar-conta" className={styles.criarConta}>
              Criar conta
            </Link>
          </p>
        </div>

        <p className={`t-label ${styles.rodape}`}>Seus dados ficam só com você.</p>
      </section>

      <section
        className={styles.direita}
        data-periodo={momento.periodo}
        aria-label="Hoje"
      >
        <div className={styles.cena} aria-hidden="true">
          <div className={styles.orbita} style={sol}>
            <svg
              className={styles.trajeto}
              viewBox="0 0 100 30"
              preserveAspectRatio="none"
            >
              <path d="M0 30A50 30 0 0 1 100 30" />
            </svg>
            <span
              className={`${styles.sol} ${momento.sol === null ? styles.abaixo : ""}`}
            >
              <svg viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="disco-do-sol" x1="0.25" y1="0" x2="0.75" y2="1">
                    <stop offset="0" className={styles.luz} />
                    <stop offset="1" className={styles.brasa} />
                  </linearGradient>
                </defs>
                <path
                  className={styles.raios}
                  d="M86.0 50.0L98.0 50.0M81.2 68.0L87.2 71.5M68.0 81.2L74.0 91.6M50.0 86.0L50.0 93.0M32.0 81.2L26.0 91.6M18.8 68.0L12.8 71.5M14.0 50.0L2.0 50.0M18.8 32.0L12.8 28.5M32.0 18.8L26.0 8.4M50.0 14.0L50.0 7.0M68.0 18.8L74.0 8.4M81.2 32.0L87.2 28.5"
                />
                <circle cx="50" cy="50" r="28" fill="url(#disco-do-sol)" />
              </svg>
            </span>
          </div>
          <span className={styles.estrelas} />
          <svg
            className={`${styles.morro} ${styles.morroFundo}`}
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
          >
            <path d="M0 40C240 20 480 20 720 38S1200 56 1440 30V120H0Z" />
          </svg>
          <svg
            className={`${styles.morro} ${styles.morroMeio}`}
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
          >
            <path d="M0 50C300 74 560 70 820 48S1260 22 1440 44V120H0Z" />
          </svg>
          <svg
            className={`${styles.morro} ${styles.morroFrente}`}
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
          >
            <path d="M0 50C320 30 620 30 900 48S1260 70 1440 46V120H0Z" />
          </svg>
        </div>

        <div className={styles.texto}>
          <p className={styles.saudacao}>{momento.saudacao}</p>
          <p className={styles.data}>{momento.data || "\u00a0"}</p>
          <p className={styles.frase}>{momento.frase}</p>
        </div>
      </section>
    </main>
  );
}
