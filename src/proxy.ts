import { NextResponse, type NextRequest } from "next/server";
import { lerConfigAuth } from "@/lib/auth/config";
import { COOKIE_SESSAO, tokenValido } from "@/lib/auth/sessao";

// Tudo exige sessão, menos a página de login e o que o navegador precisa
// para instalar o app (manifesto, ícones, service worker, página offline).
export async function proxy(request: NextRequest) {
  const { segredo } = lerConfigAuth();
  const token = request.cookies.get(COOKIE_SESSAO)?.value;
  const logado = await tokenValido(token, segredo, Math.floor(Date.now() / 1000));

  if (logado) return NextResponse.next();

  const destino = new URL("/entrar", request.url);
  return NextResponse.redirect(destino);
}

export const config = {
  matcher: [
    "/((?!entrar|api/cron/|_next/static|_next/image|icons/|manifest.webmanifest|sw.js|offline.html|favicon.ico|icon.svg).*)",
  ],
};
