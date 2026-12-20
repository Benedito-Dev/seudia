"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import {
  ajustarAguaAcao,
  definirCoposAcao,
  editarSerieAcao,
  marcarExercicioAcao,
  salvarRefeicaoAcao,
} from "@/app/acoes/corpo";
import { litros } from "@/lib/rules/agua";
import type { Corpo } from "@/server/corpo";
import { Chip, Passo, Voltar, juntar } from "./comum";
import ui from "./ui.module.css";
import styles from "./painel-corpo.module.css";

const REFEICOES = [
  { slot: "cafe", nome: "Café" },
  { slot: "almoco", nome: "Almoço" },
  { slot: "lanche", nome: "Lanche" },
  { slot: "jantar", nome: "Jantar" },
] as const;

const tracos = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const ICONES: Record<string, React.ReactNode> = {
  cafe: (
    <svg {...tracos}>
      <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3" />
    </svg>
  ),
  almoco: (
    <svg {...tracos}>
      <circle cx="12" cy="13" r="7" />
      <circle cx="12" cy="13" r="3" />
      <path d="M12 3v2" />
    </svg>
  ),
  lanche: (
    <svg {...tracos}>
      <path d="M12 8c-1.5-2-5-2-6 1-1 3 1 9 4 10 1 .4 1.5.2 2 0 .5.2 1 .4 2 0 3-1 5-7 4-10-1-3-4.500-3-6-1zM12 8c0-2 1-3 3-4" />
    </svg>
  ),
  jantar: (
    <svg {...tracos}>
      <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10" />
    </svg>
  ),
};

type ItemEditavel = {
  chave: string;
  nome: string;
  meta: number;
  unidade: "repeticoes" | "minutos";
  passo: number;
};

const textoMeta = (meta: number, unidade: string) =>
  unidade === "minutos" ? `${meta} min` : `${meta}x`;

export function PainelCorpo({ corpo }: { corpo: Corpo }) {
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  const [serie, marcarLocal] = useOptimistic(
    corpo.serie,
    (atual, a: { id: string; feito: boolean }) =>
      atual.map((e) => (e.id === a.id ? { ...e, feito: a.feito } : e)),
  );
  const [copos, coposLocal] = useOptimistic(corpo.agua.copos, (_a, novo: number) => novo);

  const feitos = serie.filter((e) => e.feito).length;
  const completa = serie.length > 0 && feitos === serie.length;
  const metaBatida = copos >= corpo.agua.meta;

  const [editando, setEditando] = useState(false);
  const [itens, setItens] = useState<ItemEditavel[]>([]);
  const [novoNome, setNovoNome] = useState("");
  const [editandoAgua, setEditandoAgua] = useState(false);
  const [metaAgua, setMetaAgua] = useState(corpo.agua.meta);
  const [copoMl, setCopoMl] = useState(corpo.agua.copoMl);
  const [refeicao, setRefeicao] = useState<string | null>(null);
  const [texto, setTexto] = useState("");

  function rodar(
    fn: () => Promise<{ ok: boolean; motivo?: string }>,
    depois?: () => void,
  ) {
    setErro(null);
    iniciar(async () => {
      const r = await fn();
      if (!r.ok) setErro(r.motivo ?? "Não consegui salvar. Tente de novo.");
      else depois?.();
    });
  }

  function tocarExercicio(id: string, feito: boolean) {
    setErro(null);
    iniciar(async () => {
      marcarLocal({ id, feito: !feito });
      const r = await marcarExercicioAcao(id, !feito);
      if (!r.ok) setErro(r.motivo);
    });
  }

  function mudarCopos(novo: number) {
    setErro(null);
    iniciar(async () => {
      coposLocal(novo);
      const r = await definirCoposAcao(novo);
      if (!r.ok) setErro(r.motivo);
    });
  }

  function abrirEdicao() {
    setItens(
      corpo.serie.map((e) => ({
        chave: e.id,
        nome: e.nome,
        meta: e.meta,
        unidade: e.unidade,
        passo: e.passo,
      })),
    );
    setEditando(true);
  }

  function adicionar() {
    const nome = novoNome.trim();
    if (!nome) return;
    setItens((l) => [
      ...l,
      { chave: `novo-${Date.now()}`, nome, meta: 10, unidade: "repeticoes", passo: 5 },
    ]);
    setNovoNome("");
  }

  function salvarSerie() {
    rodar(
      () =>
        editarSerieAcao(
          itens.map((i) => ({
            nome: i.nome,
            meta: i.meta,
            unidade: i.unidade,
            passo: i.passo,
          })),
        ),
      () => setEditando(false),
    );
  }

  function abrirRefeicao(slot: string) {
    setRefeicao(slot);
    setTexto(corpo.refeicoes[slot]?.descricao ?? "");
  }

  return (
    <div className={`${ui.pagina} ${styles.grade}`}>
      <header className={ui.topo}>
        <Voltar para="/" rotulo="Voltar para Hoje" />
        <h1 className="t-screen-title" style={{ margin: 0 }}>
          Corpo
        </h1>
      </header>

      {corpo.fechado ? (
        <p className={juntar("t-label", ui.erro)}>
          O dia está fechado. Amanhã você registra de novo.
        </p>
      ) : null}
      {corpo.descanso ? (
        <p className="t-label" style={{ margin: 0 }}>
          Hoje é seu dia de descanso. Treinar é opcional e não conta para o dia.
        </p>
      ) : null}

      <section
        className={juntar(ui.cartao, styles.serie, completa && ui.cartaoVerde)}
        aria-labelledby="t-serie"
      >
        <div className={styles.serieTopo}>
          <div
            className={styles.anel}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={serie.length}
            aria-valuenow={feitos}
            aria-label="Progresso da série"
          >
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <circle className={styles.anelTrilho} cx="22" cy="22" r="18" />
              <circle
                className={styles.anelCheio}
                cx="22"
                cy="22"
                r="18"
                pathLength={100}
                strokeDasharray={`${serie.length ? (feitos / serie.length) * 100 : 0} 100`}
              />
            </svg>
            <span className={styles.anelNumero}>
              {feitos}
              <small>/{serie.length}</small>
            </span>
          </div>
          <div className={styles.serieTextos}>
            <h2 id="t-serie" className="t-overline" style={{ margin: 0 }}>
              {completa ? "SÉRIE COMPLETA" : "SÉRIE DE HOJE"}
            </h2>
            <p className={styles.serieFrase}>
              {completa
                ? "Treino marcado. Bom trabalho."
                : feitos === 0
                  ? "Bora começar o treino."
                  : `Faltam ${serie.length - feitos}. Já está andando.`}
            </p>
          </div>
        </div>

        {editando ? (
          <>
            <ul className={ui.lista} style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {itens.map((i, idx) => (
                <li key={i.chave} className={styles.itemEdicao}>
                  <span className="t-body-strong" style={{ flex: 1 }}>
                    {i.nome}
                  </span>
                  <Passo
                    valor={i.meta}
                    texto={textoMeta(i.meta, i.unidade)}
                    passo={i.passo}
                    minimo={1}
                    maximo={999}
                    rotuloMenos={`Diminuir meta de ${i.nome}`}
                    rotuloMais={`Aumentar meta de ${i.nome}`}
                    aoMudar={(v) =>
                      setItens((l) =>
                        l.map((x, k) => (k === idx ? { ...x, meta: v } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className={ui.icone}
                    aria-label={`Tirar ${i.nome} da série`}
                    disabled={itens.length <= 1}
                    onClick={() => setItens((l) => l.filter((_, k) => k !== idx))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <div className={styles.novo}>
              <input
                className={ui.campo}
                value={novoNome}
                maxLength={40}
                placeholder="Novo exercício"
                aria-label="Nome do novo exercício"
                onChange={(e) => setNovoNome(e.target.value)}
              />
              <button
                type="button"
                className={ui.botao}
                onClick={adicionar}
                disabled={!novoNome.trim()}
              >
                + Adicionar à série
              </button>
            </div>
            <p className="t-label" style={{ margin: 0 }}>
              A mudança vale a partir de amanhã.
            </p>
            <div className={ui.chips}>
              <button type="button" className={ui.botao} onClick={salvarSerie}>
                Salvar série
              </button>
              <button
                type="button"
                className={juntar(ui.botao, ui.botaoSecundario)}
                onClick={() => setEditando(false)}
              >
                Cancelar
              </button>
            </div>
          </>
        ) : (
          <>
            <ul className={ui.lista} style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {serie.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    aria-pressed={e.feito}
                    onClick={() => tocarExercicio(e.id, e.feito)}
                    className={juntar(styles.exercicio, e.feito && styles.exercicioFeito)}
                    disabled={corpo.fechado}
                  >
                    <span
                      className={juntar(styles.marca, e.feito && styles.marcaFeita)}
                      aria-hidden="true"
                    >
                      {e.feito ? "✓" : ""}
                    </span>
                    <span
                      className="t-body-strong"
                      style={{ flex: 1, textAlign: "left" }}
                    >
                      {e.nome}
                    </span>
                    <span className="t-label">{textoMeta(e.meta, e.unidade)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {corpo.extras.length > 0 ? (
              <p className="t-label" style={{ margin: 0 }}>
                Extra de hoje:{" "}
                {corpo.extras.map((x) => `${x.nome} ${x.minutos} min`).join(", ")}
              </p>
            ) : null}
            <div className={ui.chips}>
              <Link
                href="/registro?tipo=treino"
                className={juntar(ui.botao, ui.botaoSecundario)}
              >
                + Extra só hoje
              </Link>
              <button
                type="button"
                className={juntar(ui.botao, ui.botaoSecundario)}
                onClick={abrirEdicao}
                disabled={corpo.fechado}
              >
                Editar série
              </button>
            </div>
          </>
        )}
      </section>

      <section
        className={juntar(ui.cartao, styles.agua, metaBatida && ui.cartaoVerde)}
        aria-labelledby="t-agua"
      >
        <div className={ui.topo}>
          <h2 id="t-agua" className="t-overline" style={{ margin: 0 }}>
            {metaBatida ? "ÁGUA · META BATIDA" : "ÁGUA"}
          </h2>
        </div>
        <div className={styles.aguaCorpo}>
          <div
            className={styles.copoGrande}
            role="img"
            aria-label={`${copos} de ${corpo.agua.meta} copos`}
          >
            <div
              className={styles.nivel}
              style={{
                height: `${Math.min(1, copos / Math.max(1, corpo.agua.meta)) * 84}%`,
              }}
            >
              <span key={copos} className={styles.ondas} />
              <span className={styles.bolha} />
              <span className={styles.bolha} />
              <span className={styles.bolha} />
            </div>
          </div>
          <div className={styles.aguaTextos}>
            <span className={styles.aguaNumero}>
              {copos}
              <small>/{corpo.agua.meta} copos</small>
            </span>
            <span className="t-label">
              {litros(copos, corpo.agua.copoMl)} de{" "}
              {litros(corpo.agua.meta, corpo.agua.copoMl)}
            </span>
            <div className={styles.aguaBotoes}>
              <button
                type="button"
                className={styles.menos}
                onClick={() => mudarCopos(copos - 1)}
                disabled={corpo.fechado || copos <= 0}
                aria-label="Tirar 1 copo"
              >
                −
              </button>
              <button
                type="button"
                className={styles.mais}
                onClick={() => mudarCopos(copos + 1)}
                disabled={corpo.fechado || copos >= corpo.agua.meta + 4}
              >
                + 1 copo
              </button>
              <button
                type="button"
                className={styles.metaBotao}
                onClick={() => setEditandoAgua((v) => !v)}
                aria-expanded={editandoAgua}
              >
                Meta
              </button>
            </div>
          </div>
        </div>
        {editandoAgua ? (
          <div className={ui.rotulo}>
            <div className={ui.linhaCampo}>
              <span className="t-body">Meta</span>
              <Passo
                valor={metaAgua}
                texto={`${metaAgua} copos`}
                passo={1}
                minimo={2}
                maximo={16}
                aoMudar={setMetaAgua}
                rotuloMenos="Menos um copo na meta"
                rotuloMais="Mais um copo na meta"
              />
            </div>
            <div className={ui.chips} role="group" aria-label="Tamanho do copo">
              {[200, 250, 300].map((ml) => (
                <Chip key={ml} ativo={copoMl === ml} aoTocar={() => setCopoMl(ml)}>
                  {ml} ml
                </Chip>
              ))}
            </div>
            <button
              type="button"
              className={ui.botao}
              onClick={() =>
                rodar(
                  () => ajustarAguaAcao(metaAgua, copoMl),
                  () => setEditandoAgua(false),
                )
              }
            >
              Salvar meta
            </button>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="t-comida" className={juntar(ui.rotulo, styles.comida)}>
        <h2 id="t-comida" className="t-overline" style={{ margin: 0 }}>
          REFEIÇÕES
        </h2>
        <div className={styles.refeicoes}>
          {REFEICOES.map((r) => {
            const registro = corpo.refeicoes[r.slot];
            return (
              <button
                key={r.slot}
                type="button"
                className={juntar(styles.refeicao, !registro && styles.refeicaoVazia)}
                onClick={() => abrirRefeicao(r.slot)}
                disabled={corpo.fechado}
              >
                <span className={styles.refeicaoTopo}>
                  <span className={styles.refeicaoIcone}>{ICONES[r.slot]}</span>
                  <span className="t-micro">{r.nome}</span>
                </span>
                <span className={styles.refeicaoTexto}>
                  {registro ? registro.descricao : "Toque pra registrar"}
                </span>
              </button>
            );
          })}
        </div>
        {refeicao ? (
          <div className={ui.cartao}>
            <label className={ui.rotulo}>
              <span className="t-label">
                {REFEICOES.find((r) => r.slot === refeicao)?.nome}: o que você comeu?
              </span>
              <textarea
                className={ui.campo}
                value={texto}
                maxLength={300}
                onChange={(e) => setTexto(e.target.value)}
              />
            </label>
            <div className={ui.chips}>
              <button
                type="button"
                className={ui.botao}
                disabled={!texto.trim()}
                onClick={() =>
                  rodar(
                    () => salvarRefeicaoAcao(refeicao, texto),
                    () => setRefeicao(null),
                  )
                }
              >
                Salvar
              </button>
              <button
                type="button"
                className={juntar(ui.botao, ui.botaoSecundario)}
                onClick={() => setRefeicao(null)}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {erro ? (
        <p role="alert" className={juntar("t-label", ui.erro)}>
          {erro}
        </p>
      ) : null}
    </div>
  );
}
