"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  registrarExtraAcao,
  salvarNotaAcao,
  salvarRefeicaoAcao,
} from "@/app/acoes/corpo";
import { Chip, Passo, Voltar, juntar } from "./comum";
import ui from "./ui.module.css";

type Tipo = "comida" | "treino" | "nota";

const OPCOES: { tipo: Tipo; nome: string; dica: string }[] = [
  { tipo: "comida", nome: "Comida", dica: "O que você comeu" },
  { tipo: "treino", nome: "Treino extra", dica: "Algo além da série" },
  { tipo: "nota", nome: "Nota", dica: "Vai pra done-list do dia" },
];
const REFEICOES = [
  { slot: "cafe", nome: "Café" },
  { slot: "almoco", nome: "Almoço" },
  { slot: "lanche", nome: "Lanche" },
  { slot: "jantar", nome: "Jantar" },
];
const EXTRAS = ["Corrida", "Caminhada", "Bicicleta", "Alongamento", "Outro"];

export function PainelRegistro({ inicial }: { inicial: Tipo | null }) {
  const [tipo, setTipo] = useState<Tipo | null>(inicial);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState<string | null>(null);

  const [slot, setSlot] = useState("almoco");
  const [comida, setComida] = useState("");
  const [extra, setExtra] = useState("Corrida");
  const [outro, setOutro] = useState("");
  const [minutos, setMinutos] = useState(30);
  const [nota, setNota] = useState("");

  function salvar() {
    setErro(null);
    iniciar(async () => {
      let r;
      let resumo = "";
      if (tipo === "comida") {
        r = await salvarRefeicaoAcao(slot, comida);
        resumo = `${REFEICOES.find((x) => x.slot === slot)?.nome}: ${comida.trim()}`;
      } else if (tipo === "treino") {
        const nome = extra === "Outro" ? outro : extra;
        r = await registrarExtraAcao(nome, minutos);
        resumo = `${nome.trim()} · ${minutos} min`;
      } else {
        r = await salvarNotaAcao(nota);
        resumo = nota.trim();
      }
      if (!r.ok) return setErro(r.motivo);
      setFeito(resumo);
    });
  }

  function novoRegistro() {
    setFeito(null);
    setTipo(null);
    setComida("");
    setOutro("");
    setNota("");
  }

  if (feito) {
    return (
      <div className={`${ui.pagina} ${ui.estreita}`}>
        <div className={juntar(ui.cartao, ui.cartaoVerde)}>
          <h1 className="t-screen-title" style={{ margin: 0 }}>
            Registrado
          </h1>
          <p className="t-body" style={{ margin: 0 }}>
            {feito}
          </p>
        </div>
        <button
          type="button"
          className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
          onClick={novoRegistro}
        >
          Registrar outro
        </button>
        <Link href="/" className={juntar(ui.botao, ui.largo)}>
          Voltar pro Hoje
        </Link>
      </div>
    );
  }

  const pronto =
    tipo === "comida"
      ? comida.trim().length > 0
      : tipo === "treino"
        ? extra !== "Outro" || outro.trim().length > 0
        : nota.trim().length > 0;

  return (
    <div className={`${ui.pagina} ${ui.estreita}`}>
      <header className={ui.topo}>
        <Voltar para="/" rotulo="Voltar para Hoje" />
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          Registrar
        </h1>
      </header>

      <div className={ui.lista} role="group" aria-label="O que registrar">
        {OPCOES.map((o) => (
          <button
            key={o.tipo}
            type="button"
            aria-pressed={tipo === o.tipo}
            onClick={() => setTipo(o.tipo)}
            className={juntar(ui.cartao, ui.largo)}
            style={{
              textAlign: "left",
              cursor: "pointer",
              color: "var(--ink)",
              borderColor: tipo === o.tipo ? "var(--ink)" : undefined,
              font: "inherit",
            }}
          >
            <span className="t-body-strong">{o.nome}</span>
            <span className="t-label">{o.dica}</span>
          </button>
        ))}
      </div>

      {tipo === "comida" ? (
        <div className={ui.cartao}>
          <div className={ui.chips} role="group" aria-label="Refeição">
            {REFEICOES.map((r) => (
              <Chip key={r.slot} ativo={slot === r.slot} aoTocar={() => setSlot(r.slot)}>
                {r.nome}
              </Chip>
            ))}
          </div>
          <label className={ui.rotulo}>
            <span className="t-label">O que você comeu</span>
            <textarea
              className={ui.campo}
              value={comida}
              maxLength={300}
              onChange={(e) => setComida(e.target.value)}
            />
          </label>
        </div>
      ) : null}

      {tipo === "treino" ? (
        <div className={ui.cartao}>
          <div className={ui.chips} role="group" aria-label="Tipo de treino">
            {EXTRAS.map((x) => (
              <Chip key={x} ativo={extra === x} aoTocar={() => setExtra(x)}>
                {x}
              </Chip>
            ))}
          </div>
          {extra === "Outro" ? (
            <input
              className={ui.campo}
              value={outro}
              maxLength={40}
              aria-label="Nome do treino"
              placeholder="Qual?"
              onChange={(e) => setOutro(e.target.value)}
            />
          ) : null}
          <div className={ui.linhaCampo}>
            <span className="t-body">Duração</span>
            <Passo
              valor={minutos}
              texto={`${minutos} min`}
              aoMudar={setMinutos}
              minimo={5}
              maximo={180}
              passo={5}
              rotuloMenos="Menos 5 minutos"
              rotuloMais="Mais 5 minutos"
            />
          </div>
          <p className="t-label" style={{ margin: 0 }}>
            Fica registrado no dia. Não mexe na série.
          </p>
        </div>
      ) : null}

      {tipo === "nota" ? (
        <label className={ui.rotulo}>
          <span className="t-label">Nota</span>
          <textarea
            className={ui.campo}
            value={nota}
            maxLength={500}
            onChange={(e) => setNota(e.target.value)}
          />
        </label>
      ) : null}

      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}

      {tipo ? (
        <button
          type="button"
          className={juntar(ui.botao, ui.largo)}
          disabled={!pronto || pendente}
          onClick={salvar}
        >
          Salvar
        </button>
      ) : null}
      <p className="t-label" style={{ margin: 0 }}>
        Gastos ficam para quando o Meu Bolso estiver conectado.
      </p>
    </div>
  );
}
