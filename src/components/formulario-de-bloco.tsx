"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { criarBlocoAcao, editarBlocoAcao, excluirBlocoAcao } from "@/app/acoes/rotina";
import { mensagemDoProblema, validarBloco } from "@/lib/rules/blocos";
import { horaCurta } from "@/lib/rules/dia";
import type { Bloco } from "@/lib/rules/rotina";
import type { BlocoDaRotina } from "@/server/rotina";
import {
  Chip,
  DIAS_CURTOS,
  DIAS_NOMES,
  ORDEM_SEMANA,
  Passo,
  Voltar,
  juntar,
} from "./comum";
import ui from "./ui.module.css";

type Props = {
  existentes: Bloco[];
  habitos: { id: string; nome: string }[];
  /** Quando existe, é edição. */
  bloco?: BlocoDaRotina;
};

const LEMBRETES: { valor: number | null; rotulo: string }[] = [
  { valor: null, rotulo: "Sem" },
  { valor: 0, rotulo: "Na hora" },
  { valor: 5, rotulo: "5 min" },
  { valor: 15, rotulo: "15 min" },
];

export function FormularioDeBloco({ existentes, habitos, bloco }: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const trancado = bloco?.tipo === "fechar";

  const [nome, setNome] = useState(bloco?.nome ?? "");
  const [inicio, setInicio] = useState(bloco?.inicio ?? 21 * 60);
  const [fim, setFim] = useState(bloco?.fim ?? 21 * 60 + 30);
  const [dias, setDias] = useState<number[]>(bloco?.dias ?? [1, 2, 3, 4, 5]);
  const [lembrete, setLembrete] = useState<number | null>(bloco?.lembrete ?? 0);
  const [habitoId, setHabitoId] = useState<string | null>(bloco?.habitoId ?? null);
  const [erro, setErro] = useState<string | null>(null);
  const [criado, setCriado] = useState<{ nome: string; resumo: string } | null>(null);
  const [confirmarExcluir, setConfirmarExcluir] = useState(false);

  const entrada = { nome, inicio, fim, dias, lembrete, habitoId };
  const problema = validarBloco(
    {
      id: bloco?.id,
      name: nome,
      startMin: inicio,
      endMin: fim,
      weekdays: dias,
      kind: bloco?.tipo ?? "normal",
    },
    existentes,
  );
  const aviso =
    problema && (problema.tipo === "conflito" || problema.tipo === "treino")
      ? problema
      : null;
  const textoDoBotao =
    problema?.tipo === "nome"
      ? "Dê um nome ao bloco"
      : problema?.tipo === "dias"
        ? "Escolha ao menos um dia"
        : problema
          ? "Ajuste o horário"
          : bloco
            ? "Salvar bloco"
            : "Criar bloco";

  function moverInicio(novo: number) {
    const duracao = fim - inicio;
    const fimNovo = Math.min(1439, novo + duracao);
    setInicio(novo);
    setFim(Math.max(fimNovo, novo + 15));
  }

  function alternarDia(d: number) {
    setDias((atual) =>
      atual.includes(d) ? atual.filter((x) => x !== d) : [...atual, d],
    );
  }

  function salvar() {
    if (problema) return;
    setErro(null);
    iniciar(async () => {
      const r = bloco
        ? await editarBlocoAcao(bloco.id, entrada)
        : await criarBlocoAcao(entrada);
      if (!r.ok) return setErro(r.motivo);
      const resumo = `${horaCurta(inicio)} – ${horaCurta(fim)} · ${ORDEM_SEMANA.filter(
        (d) => dias.includes(d),
      )
        .map((d) => DIAS_NOMES[d].slice(0, 3))
        .join(", ")}`;
      if (bloco) router.push("/rotina");
      else setCriado({ nome: nome.trim(), resumo });
    });
  }

  function excluir() {
    if (!bloco) return;
    iniciar(async () => {
      const r = await excluirBlocoAcao(bloco.id);
      if (!r.ok) return setErro(r.motivo);
      router.push("/rotina");
    });
  }

  if (criado) {
    return (
      <div className={`${ui.pagina} ${ui.estreita}`}>
        <div className={juntar(ui.cartao, ui.cartaoVerde)}>
          <h1 className="t-screen-title" style={{ margin: 0 }}>
            Bloco criado
          </h1>
          <p className="t-body-strong" style={{ margin: 0 }}>
            {criado.nome}
          </p>
          <p className="t-body" style={{ margin: 0 }}>
            {criado.resumo}
          </p>
        </div>
        <Link href="/rotina" className={juntar(ui.botao, ui.largo)}>
          Ver na Rotina
        </Link>
      </div>
    );
  }

  return (
    <div className={`${ui.pagina} ${ui.estreita}`}>
      <header className={ui.topo}>
        <Voltar para="/rotina" rotulo="Voltar para a Rotina" />
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          {bloco ? "Editar bloco" : "Novo bloco"}
        </h1>
      </header>

      <label className={ui.rotulo}>
        <span className="t-overline">NOME</span>
        <input
          className={ui.campo}
          value={nome}
          maxLength={60}
          disabled={trancado}
          placeholder="Ex.: Leitura"
          onChange={(e) => setNome(e.target.value)}
        />
      </label>

      {trancado ? (
        <p className="t-label" style={{ margin: 0 }}>
          O horário de fechar o dia muda em Ajustes.
        </p>
      ) : (
        <div className={ui.cartao}>
          <div className={ui.linhaCampo}>
            <span className="t-body">Começa</span>
            <Passo
              valor={inicio}
              texto={horaCurta(inicio)}
              aoMudar={moverInicio}
              minimo={5 * 60}
              maximo={23 * 60 + 45}
              passo={15}
              rotuloMenos="Começar 15 minutos antes"
              rotuloMais="Começar 15 minutos depois"
            />
          </div>
          <div className={ui.linhaCampo}>
            <span className="t-body">Termina</span>
            <Passo
              valor={fim}
              texto={horaCurta(fim)}
              aoMudar={setFim}
              minimo={inicio + 15}
              maximo={1439}
              passo={15}
              rotuloMenos="Terminar 15 minutos antes"
              rotuloMais="Terminar 15 minutos depois"
            />
          </div>
        </div>
      )}

      {aviso ? (
        <div className={ui.alerta} role="alert">
          <span className="t-body-strong">{mensagemDoProblema(aviso)}</span>
          {aviso.sugestaoInicio !== null ? (
            <button
              type="button"
              className={juntar(ui.botao, ui.botaoSecundario)}
              onClick={() => moverInicio(aviso.sugestaoInicio as number)}
            >
              Mover pra {horaCurta(aviso.sugestaoInicio)}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={ui.rotulo}>
        <span className="t-overline" id="rotulo-dias">
          DIAS
        </span>
        <div className={ui.chips} role="group" aria-labelledby="rotulo-dias">
          {ORDEM_SEMANA.map((d) => (
            <Chip
              key={d}
              ativo={dias.includes(d)}
              aoTocar={() => alternarDia(d)}
              rotulo={DIAS_NOMES[d]}
            >
              {DIAS_CURTOS[d]}
            </Chip>
          ))}
        </div>
      </div>

      <div className={ui.rotulo}>
        <span className="t-overline" id="rotulo-lembrete">
          LEMBRETE
        </span>
        <div className={ui.chips} role="group" aria-labelledby="rotulo-lembrete">
          {LEMBRETES.map((l) => (
            <Chip
              key={l.rotulo}
              ativo={lembrete === l.valor}
              aoTocar={() => setLembrete(l.valor)}
            >
              {l.rotulo}
            </Chip>
          ))}
        </div>
      </div>

      {!trancado ? (
        <div className={ui.rotulo}>
          <span className="t-overline" id="rotulo-habito">
            LIGAR A UM HÁBITO
          </span>
          <div className={ui.chips} role="group" aria-labelledby="rotulo-habito">
            <Chip ativo={habitoId === null} aoTocar={() => setHabitoId(null)}>
              Nenhum
            </Chip>
            {habitos.map((h) => (
              <Chip
                key={h.id}
                ativo={habitoId === h.id}
                aoTocar={() => setHabitoId(h.id)}
              >
                {h.nome}
              </Chip>
            ))}
          </div>
          <p className="t-label" style={{ margin: 0 }}>
            Bloco ligado conta como cumprido quando o hábito é marcado.
          </p>
        </div>
      ) : null}

      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}

      <button
        type="button"
        className={juntar(ui.botao, ui.largo)}
        disabled={!!problema || pendente}
        onClick={salvar}
      >
        {textoDoBotao}
      </button>

      {bloco && !trancado ? (
        confirmarExcluir ? (
          <div className={ui.cartao}>
            <p className="t-body" style={{ margin: 0 }}>
              Apagar o bloco {bloco.nome}?
            </p>
            <div className={ui.chips}>
              <button
                type="button"
                className={ui.botao}
                onClick={excluir}
                disabled={pendente}
              >
                Apagar
              </button>
              <button
                type="button"
                className={juntar(ui.botao, ui.botaoSecundario)}
                onClick={() => setConfirmarExcluir(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className={juntar(ui.botao, ui.botaoSecundario, ui.largo)}
            onClick={() => setConfirmarExcluir(true)}
          >
            Apagar bloco
          </button>
        )
      ) : null}
    </div>
  );
}
