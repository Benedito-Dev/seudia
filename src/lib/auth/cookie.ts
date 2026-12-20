import "server-only";
import { cookies, headers } from "next/headers";
import { COOKIE_SESSAO, DURACAO_COOKIE_S } from "./sessao";
import { criarSessao } from "./sessoes";

/** Cria a sessão no banco e entrega o cookie ao navegador. */
export async function abrirSessaoNoNavegador(userId: string) {
  const h = await headers();
  const token = await criarSessao(userId, h.get("user-agent"));
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    // Na Vercel a requisição chega com x-forwarded-proto=https. O WebKit
    // recusa cookie Secure em http://localhost, então não forçamos ali.
    secure: h.get("x-forwarded-proto") === "https",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_COOKIE_S,
  });
}
