"use client";

import { useState, useTransition } from "react";
import { sairDeTodosOsOutrosAcao, salvarAjustesAcao } from "@/app/acoes/ajustes";
import type { Ajustes, MudancaDeAjustes } from "@/server/ajustes";
import { AtivarAvisos } from "./ativar-avisos";
import { BotaoSair } from "./botao-sair";
import {
  Chip,
  DIAS_CURTOS,
  DIAS_NOMES,
  Interruptor,
  ORDEM_SEMANA,
  Voltar,
  juntar,
} from "./comum";
import ui from "./ui.module.css";
import styles from "./painel-ajustes.module.css";

const HORAS = [
  { valor: 21 * 60, rotulo: "21:00" },
  { valor: 22 * 60, rotulo: "22:00" },
  { valor: 23 * 60, rotulo: "23:00" },
  { valor: 0, rotulo: "00:00" },
];
const TEMAS = [
  { valor: "sistema", rotulo: "Sistema" },
  { valor: "claro", rotulo: "Claro" },
  { valor: "escuro", rotulo: "Escuro" },
] as const;

function aplicarTema(tema: Ajustes["tema"]) {
  localStorage.setItem("seudia-tema", tema);
  const escuro =
    tema === "escuro" ||
    (tema === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  if (tema === "sistema") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", escuro ? "dark" : "light");
}

export function PainelAjustes({ inicial }: { inicial: Ajustes }) {
  const [a, setA] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const [saindo, iniciarSaida] = useTransition();

  function mudar(m: MudancaDeAjustes) {
    const anterior = a;
    setA({ ...a, ...m });
    setErro(null);
    iniciar(async () => {
      const r = await salvarAjustesAcao(m);
      if (!r.ok) {
        setA(anterior);
        setErro(r.motivo);
      }
    });
  }

  return (
    <div className={ui.pagina}>
      <header className={ui.topo}>
        <Voltar para="/" rotulo="Voltar para Hoje" />
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          Ajustes
        </h1>
      </header>

      <div className={styles.colunas}>
        <section className={ui.cartao} aria-labelledby="s-relatorio">
          <h2 id="s-relatorio" className="t-overline" style={{ margin: 0 }}>
            RELATÓRIO DO DIA
          </h2>
          <label className={ui.rotulo}>
            <span className="t-label">Nome do parceiro</span>
            <input
              className={ui.campo}
              defaultValue={a.parceiro}
              maxLength={60}
              autoComplete="off"
              onBlur={(e) =>
                e.target.value !== a.parceiro && mudar({ parceiro: e.target.value })
              }
            />
          </label>
          <label className={ui.rotulo}>
            <span className="t-label">WhatsApp com DDD</span>
            <input
              className={ui.campo}
              defaultValue={a.telefone}
              inputMode="tel"
              autoComplete="off"
              placeholder="(85) 99999-9999"
              onBlur={(e) =>
                e.target.value !== a.telefone && mudar({ telefone: e.target.value })
              }
            />
          </label>
          <div className={ui.linhaCampo}>
            <span className="t-body">Enviar ao fechar o dia</span>
            <Interruptor
              ligado={a.enviarRelatorio}
              rotulo="Enviar relatório ao fechar o dia"
              aoMudar={(v) => mudar({ enviarRelatorio: v })}
            />
          </div>
        </section>

        <section className={ui.cartao} aria-labelledby="s-lembretes">
          <h2 id="s-lembretes" className="t-overline" style={{ margin: 0 }}>
            LEMBRETES
          </h2>
          <AtivarAvisos />
          <div className={ui.linhaCampo}>
            <span className="t-body">Lembretes dos blocos</span>
            <Interruptor
              ligado={a.avisarBlocos}
              rotulo="Lembretes dos blocos"
              aoMudar={(v) => mudar({ avisarBlocos: v })}
            />
          </div>
          <div className={ui.linhaCampo}>
            <span className="t-body">Lembrete de água</span>
            <Interruptor
              ligado={a.avisarAgua}
              rotulo="Lembrete de água"
              aoMudar={(v) => mudar({ avisarAgua: v })}
            />
          </div>
          <div className={ui.rotulo}>
            <span className="t-label" id="l-fechar">
              Fechar o dia às
            </span>
            <div className={ui.chips} role="group" aria-labelledby="l-fechar">
              {HORAS.map((h) => (
                <Chip
                  key={h.valor}
                  ativo={a.fecharAs === h.valor}
                  aoTocar={() => mudar({ fecharAs: h.valor })}
                >
                  {h.rotulo}
                </Chip>
              ))}
            </div>
          </div>
        </section>

        <section className={ui.cartao} aria-labelledby="s-treino">
          <h2 id="s-treino" className="t-overline" style={{ margin: 0 }}>
            TREINO
          </h2>
          <div className={ui.rotulo}>
            <span className="t-label" id="l-descanso">
              Dia de descanso
            </span>
            <div className={ui.chips} role="group" aria-labelledby="l-descanso">
              {ORDEM_SEMANA.map((d) => (
                <Chip
                  key={d}
                  ativo={a.descanso === d}
                  aoTocar={() => mudar({ descanso: d })}
                  rotulo={DIAS_NOMES[d]}
                >
                  {DIAS_CURTOS[d]}
                </Chip>
              ))}
            </div>
          </div>
        </section>

        <section className={ui.cartao} aria-labelledby="s-aparencia">
          <h2 id="s-aparencia" className="t-overline" style={{ margin: 0 }}>
            APARÊNCIA
          </h2>
          <div className={ui.chips}>
            {TEMAS.map((t) => (
              <Chip
                key={t.valor}
                ativo={a.tema === t.valor}
                aoTocar={() => {
                  aplicarTema(t.valor);
                  mudar({ tema: t.valor });
                }}
              >
                {t.rotulo}
              </Chip>
            ))}
          </div>
        </section>

        <section className={ui.cartao} aria-labelledby="s-aparelhos">
          <h2 id="s-aparelhos" className="t-overline" style={{ margin: 0 }}>
            APARELHOS
          </h2>
          <div className={ui.linhaCampo}>
            <span className="t-body">
              {inicial.outrosAparelhos === 0
                ? "Só este aparelho está conectado"
                : inicial.outrosAparelhos === 1
                  ? "1 outro aparelho conectado"
                  : `${inicial.outrosAparelhos} outros aparelhos conectados`}
            </span>
            <button
              type="button"
              className="t-label"
              disabled={inicial.outrosAparelhos === 0 || saindo}
              onClick={() => iniciarSaida(() => void sairDeTodosOsOutrosAcao())}
            >
              Sair dos outros
            </button>
          </div>
        </section>

        <section className={ui.cartao} aria-labelledby="s-conexoes">
          <h2 id="s-conexoes" className="t-overline" style={{ margin: 0 }}>
            CONEXÕES
          </h2>
          <div className={ui.linhaCampo}>
            <span className="t-body">Meu Bolso</span>
            <span className={juntar("t-label", ui.mudo)}>Em breve</span>
          </div>
          <div className={ui.linhaCampo}>
            <span className="t-body">Claude Duet</span>
            <span className={juntar("t-label", ui.mudo)}>Em breve</span>
          </div>
        </section>
      </div>

      <section className={juntar(ui.cartao, styles.conta)} aria-labelledby="s-conta">
        <h2 id="s-conta" className="t-overline" style={{ margin: 0 }}>
          CONTA
        </h2>
        <BotaoSair variante="cartao" />
      </section>

      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}
    </div>
  );
}
