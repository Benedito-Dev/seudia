"use server";

import {
  sairDeTodosOsOutros,
  salvarAjustes,
  type MudancaDeAjustes,
} from "@/server/ajustes";
import { PEDIDO_INVALIDO, executar } from "./comum";

export async function salvarAjustesAcao(m: MudancaDeAjustes) {
  if (typeof m !== "object" || m === null) return PEDIDO_INVALIDO;
  return executar(() => salvarAjustes(m));
}

export async function sairDeTodosOsOutrosAcao() {
  return executar(() => sairDeTodosOsOutros());
}
