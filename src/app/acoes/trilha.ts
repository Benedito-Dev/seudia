"use server";

import { editarDoneList, fecharODia } from "@/server/fechar";
import {
  ajustarMeta,
  colocarNaFila,
  definirComoProximo,
  tirarDaFila,
} from "@/server/trilha";
import { PEDIDO_INVALIDO, ehInteiro, ehUuid, executar } from "./comum";

export async function definirProximoAcao(id: string) {
  if (!ehUuid(id)) return PEDIDO_INVALIDO;
  return executar(() => definirComoProximo(id));
}

export async function colocarNaFilaAcao(id: string) {
  if (!ehUuid(id)) return PEDIDO_INVALIDO;
  return executar(() => colocarNaFila(id));
}

export async function tirarDaFilaAcao(id: string) {
  if (!ehUuid(id)) return PEDIDO_INVALIDO;
  return executar(() => tirarDaFila(id));
}

export async function ajustarMetaAcao(id: string, meta: number) {
  if (!ehUuid(id) || !ehInteiro(meta)) return PEDIDO_INVALIDO;
  return executar(() => ajustarMeta(id, meta));
}

export async function fecharODiaAcao(texto: string) {
  if (typeof texto !== "string") return PEDIDO_INVALIDO;
  return executar(() => fecharODia(texto));
}

export async function editarDoneListAcao(dia: string, texto: string) {
  if (typeof dia !== "string" || typeof texto !== "string") return PEDIDO_INVALIDO;
  return executar(() => editarDoneList(dia, texto));
}
