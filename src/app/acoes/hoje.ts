"use server";

import { marcarHabito } from "@/server/hoje";
import { PEDIDO_INVALIDO, ehUuid, executar } from "./comum";

export async function marcarHabitoAcao(habitoId: string, feito: boolean) {
  if (!ehUuid(habitoId) || typeof feito !== "boolean") return PEDIDO_INVALIDO;
  return executar(() => marcarHabito(habitoId, feito));
}
