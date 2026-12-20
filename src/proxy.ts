import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO } from "@/lib/auth/sessao";
import { validarSessao } from "@/lib/auth/sessoes";

// Tudo exige sessão, menos a página de login e o que o navegador precisa
// para instalar o app (manifesto, ícones, service worker, página offline).
// A sessão é conferida no banco a cada pedido: apagar a linha derruba o aparelho na hora.
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_SESSAO)?.value;
  let sessao = null;
  try {
    sessao = await validarSessao(token);
  } catch (e) {
    // Banco fora do ar: melhor não deixar entrar do que entrar sem conferir.
    console.error(e);
  }
  if (sessao) return NextResponse.next();

  const resposta = NextResponse.redirect(new URL("/entrar", request.url));
  if (token) resposta.cookies.delete(COOKIE_SESSAO);
  return resposta;
}

export const config = {
  matcher: [
    "/((?!entrar|criar-conta|esqueci-a-senha|api/cron/|_next/static|_next/image|icons/|manifest.webmanifest|sw.js|offline.html|favicon.ico|icon.svg).*)",
  ],
};
