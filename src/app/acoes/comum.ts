import { refresh } from "next/cache";
import type { Resultado } from "@/server/base";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PEDIDO_INVALIDO = { ok: false, motivo: "Pedido inválido." } as const;

export const ehUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
export const ehInteiro = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v);

/** Roda a ação; se deu certo, pede para o Next recarregar a tela. Erros viram mensagem, sem vazar detalhes. */
export async function executar<T extends object>(
  fn: () => Promise<Resultado<T>>,
): Promise<Resultado<T>> {
  try {
    const r = await fn();
    if (r.ok) refresh();
    return r;
  } catch (e) {
    console.error(e);
    return { ok: false, motivo: "Não consegui salvar. Tente de novo." };
  }
}
