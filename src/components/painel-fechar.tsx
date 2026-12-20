"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { editarDoneListAcao, fecharODiaAcao } from "@/app/acoes/trilha";
import { marcarHabitoAcao } from "@/app/acoes/hoje";
import { arcoDoAnel } from "@/lib/rules/habitos";
import type { DadosDoFechamento } from "@/server/fechar";
import { AnelDoDia } from "./anel-do-dia";
import { Voltar, juntar } from "./comum";
import ui from "./ui.module.css";
import styles from "./painel-fechar.module.css";

const reais = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",")}`;

export function PainelFechar({ dados }: { dados: DadosDoFechamento }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [lista, setLista] = useState(dados.doneList);
  const [salvo, setSalvo] = useState(false);

  const d = dados;
  const completo = d.total > 0 && d.feitos === d.total;

  function marcar(id: string) {
    setErro(null);
    iniciar(async () => {
      const r = await marcarHabitoAcao(id, true);
      if (!r.ok) setErro(r.motivo);
    });
  }

  function fechar() {
    setErro(null);
    iniciar(async () => {
      const r = await fecharODiaAcao(lista);
      if (!r.ok) setErro(r.motivo);
    });
  }

  function salvarLista() {
    setErro(null);
    setSalvo(false);
    iniciar(async () => {
      const r = await editarDoneListAcao(d.dia, lista);
      if (!r.ok) setErro(r.motivo);
      else setSalvo(true);
    });
  }

  return (
    <div className={`${ui.pagina} ${styles.grade}`}>
      <header className={ui.topo}>
        <Voltar para="/" rotulo="Voltar para Hoje" />
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          {d.fechado ? "Dia fechado" : d.saudacao}
        </h1>
      </header>

      <AnelDoDia
        feitos={d.feitos}
        total={d.total}
        completo={d.fechado ? completo : false}
        arco={arcoDoAnel(d.feitos, d.total)}
        legenda={d.fechado ? "dia fechado" : "hábitos hoje"}
      />
      <p className="t-label" style={{ margin: 0 }}>
        {d.sequencia > 0
          ? `Sequência: ${d.sequencia} ${d.sequencia === 1 ? "dia" : "dias"}`
          : "Sem sequência no momento."}
        {d.diasParaDestravar !== null && d.diasParaDestravar > 0
          ? ` · faltam ${d.diasParaDestravar} para destravar um hábito`
          : ""}
      </p>

      {!d.fechado && d.faltando.length > 0 ? (
        <section className={ui.cartao} aria-labelledby="t-faltou">
          <h2 id="t-faltou" className="t-overline" style={{ margin: 0 }}>
            FALTOU {d.faltando.length} · AINDA DÁ TEMPO
          </h2>
          {d.faltando.map((h) => (
            <div key={h.id} className={ui.linhaCampo}>
              <span className="t-body-strong">{h.nome}</span>
              {h.auto ? (
                <Link href="/corpo" className={juntar(ui.botao, ui.botaoSecundario)}>
                  Abrir Corpo
                </Link>
              ) : (
                <button
                  type="button"
                  className={juntar(ui.botao, ui.botaoSecundario)}
                  disabled={pendente}
                  onClick={() => marcar(h.id)}
                >
                  Marcar feito
                </button>
              )}
            </div>
          ))}
        </section>
      ) : null}

      <label className={`${ui.rotulo} ${styles.direita}`}>
        <span className="t-overline">DONE-LIST · O QUE VOCÊ FEZ HOJE</span>
        <textarea
          className={ui.campo}
          value={lista}
          maxLength={2000}
          placeholder="Uma coisa por linha"
          disabled={d.fechado && !d.podeEditarDoneList}
          onChange={(e) => {
            setLista(e.target.value);
            setSalvo(false);
          }}
        />
      </label>

      <div className={ui.chips} role="list" aria-label="Resumo do dia">
        <div className={ui.cartao} role="listitem" style={{ flex: 1, minWidth: 90 }}>
          <span className="t-micro">BLOCOS</span>
          <span className="t-body-strong">
            {d.blocos.feitos} de {d.blocos.total}
          </span>
        </div>
        <div className={ui.cartao} role="listitem" style={{ flex: 1, minWidth: 90 }}>
          <span className="t-micro">GASTO HOJE</span>
          <span className="t-body-strong">
            {d.gastoCents === null ? "—" : reais(d.gastoCents)}
          </span>
        </div>
        <div className={ui.cartao} role="listitem" style={{ flex: 1, minWidth: 90 }}>
          <span className="t-micro">SEQUÊNCIA</span>
          <span className="t-body-strong">
            {d.sequencia} {d.sequencia === 1 ? "dia" : "dias"}
          </span>
        </div>
      </div>

      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}

      {d.fechado ? (
        <div className={ui.lista}>
          <div className={juntar(ui.cartao, ui.cartaoVerde)}>
            <p className="t-body-strong" style={{ margin: 0 }}>
              Dia fechado.
              {d.whatsapp ? " O relatório está pronto para enviar." : ""}
            </p>
            {d.relatorio ? (
              <p className="t-label" style={{ margin: 0 }}>
                {d.relatorio}
              </p>
            ) : null}
          </div>
          {d.whatsapp ? (
            <a
              href={d.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={juntar(ui.botao, ui.largo)}
            >
              Enviar pro {d.parceiro || "parceiro"} no WhatsApp
            </a>
          ) : d.enviarRelatorio ? (
            <Link
              href="/ajustes"
              className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
            >
              Cadastrar o WhatsApp do parceiro
            </Link>
          ) : null}
          {d.podeEditarDoneList ? (
            <button
              type="button"
              className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
              disabled={pendente}
              onClick={salvarLista}
            >
              Salvar done-list
            </button>
          ) : null}
          {salvo ? (
            <p role="status" className="t-label" style={{ margin: 0 }}>
              Done-list salva.
            </p>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          className={juntar(ui.botao, ui.largo)}
          disabled={pendente}
          onClick={fechar}
        >
          {d.enviarRelatorio && d.parceiro
            ? `Fechar o dia e enviar pro ${d.parceiro}`
            : "Fechar o dia"}
        </button>
      )}
    </div>
  );
}
