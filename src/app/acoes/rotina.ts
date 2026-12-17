"use server";

import {
  alternarLembrete,
  criarBloco,
  editarBloco,
  excluirBloco,
  type EntradaDeBloco,
} from "@/server/rotina";
import { PEDIDO_INVALIDO, ehInteiro, ehUuid, executar } from "./comum";

function entradaValida(e: EntradaDeBloco): boolean {
  return (
    typeof e?.nome === "string" &&
    e.nome.length <= 60 &&
    ehInteiro(e.inicio) &&
    ehInteiro(e.fim) &&
    Array.isArray(e.dias) &&
    e.dias.every(ehInteiro) &&
    (e.lembrete === null || ehInteiro(e.lembrete)) &&
    (e.habitoId === null || ehUuid(e.habitoId))
  );
}

const limpar = (e: EntradaDeBloco): EntradaDeBloco => ({
  nome: e.nome,
  inicio: e.inicio,
  fim: e.fim,
  dias: e.dias,
  lembrete: e.lembrete,
  habitoId: e.habitoId,
});

export async function criarBlocoAcao(e: EntradaDeBloco) {
  if (!entradaValida(e)) return PEDIDO_INVALIDO;
  return executar(() => criarBloco(limpar(e)));
}

export async function editarBlocoAcao(id: string, e: EntradaDeBloco) {
  if (!ehUuid(id) || !entradaValida(e)) return PEDIDO_INVALIDO;
  return executar(() => editarBloco(id, limpar(e)));
}

export async function excluirBlocoAcao(id: string) {
  if (!ehUuid(id)) return PEDIDO_INVALIDO;
  return executar(() => excluirBloco(id));
}

export async function alternarLembreteAcao(id: string) {
  if (!ehUuid(id)) return PEDIDO_INVALIDO;
  return executar(() => alternarLembrete(id));
}
