import "server-only";
import { cookies } from "next/headers";
import { COOKIE_SESSAO } from "@/lib/auth/sessao";
import { validarSessao } from "@/lib/auth/sessoes";

/** Id de quem está logado, pela sessão no banco. Sem sessão válida, erro. */
export async function usuarioId(): Promise<string> {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  const sessao = await validarSessao(token);
  if (!sessao) throw new Error("Sessão inválida.");
  return sessao.userId;
}
