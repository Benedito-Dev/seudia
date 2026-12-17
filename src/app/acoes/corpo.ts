"use server";

import {
  ajustarMetaDeAgua,
  definirCopos,
  editarSerie,
  marcarExercicio,
  registrarExtra,
  salvarNota,
  salvarRefeicao,
  type ItemDeSerie,
} from "@/server/corpo";
import { PEDIDO_INVALIDO, ehInteiro, ehUuid, executar } from "./comum";

export async function marcarExercicioAcao(id: string, feito: boolean) {
  if (!ehUuid(id) || typeof feito !== "boolean") return PEDIDO_INVALIDO;
  return executar(() => marcarExercicio(id, feito));
}

export async function definirCoposAcao(copos: number) {
  if (!ehInteiro(copos)) return PEDIDO_INVALIDO;
  return executar(() => definirCopos(copos));
}

export async function ajustarAguaAcao(meta: number, copoMl: number) {
  if (!ehInteiro(meta) || !ehInteiro(copoMl)) return PEDIDO_INVALIDO;
  return executar(() => ajustarMetaDeAgua(meta, copoMl));
}

export async function salvarRefeicaoAcao(slot: string, descricao: string) {
  if (typeof slot !== "string" || typeof descricao !== "string") return PEDIDO_INVALIDO;
  return executar(() => salvarRefeicao(slot, descricao));
}

export async function registrarExtraAcao(nome: string, minutos: number) {
  if (typeof nome !== "string" || !ehInteiro(minutos)) return PEDIDO_INVALIDO;
  return executar(() => registrarExtra(nome, minutos));
}

export async function salvarNotaAcao(texto: string) {
  if (typeof texto !== "string") return PEDIDO_INVALIDO;
  return executar(() => salvarNota(texto));
}

export async function editarSerieAcao(itens: ItemDeSerie[]) {
  if (
    !Array.isArray(itens) ||
    itens.some(
      (i) =>
        typeof i?.nome !== "string" ||
        !ehInteiro(i.meta) ||
        !ehInteiro(i.passo) ||
        typeof i.unidade !== "string",
    )
  ) {
    return PEDIDO_INVALIDO;
  }
  return executar(() =>
    editarSerie(
      itens.map((i) => ({
        nome: i.nome,
        meta: i.meta,
        passo: i.passo,
        unidade: i.unidade,
      })),
    ),
  );
}
