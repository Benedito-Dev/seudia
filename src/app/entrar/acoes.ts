"use server";

import { verify } from "@node-rs/argon2";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { lerConfigAuth } from "@/lib/auth/config";
import {
  COOKIE_SESSAO,
  DURACAO_COOKIE_S,
  iguaisEmTempoConstante,
} from "@/lib/auth/sessao";
import { criarSessao, revogarSessao } from "@/lib/auth/sessoes";
import { registrarErro, segundosBloqueado, zerarErros } from "@/lib/auth/tentativas";
import { usuarioId } from "@/server/usuario";

export type EstadoEntrar = { erro: string | null };

async function senhaConfere(digitada: string): Promise<boolean> {
  const { hash, senha } = lerConfigAuth();
  if (hash) {
    try {
      return await verify(hash, digitada);
    } catch {
      return false;
    }
  }
  return iguaisEmTempoConstante(digitada, senha ?? "");
}

export async function entrar(
  _anterior: EstadoEntrar,
  dados: FormData,
): Promise<EstadoEntrar> {
  const { email } = lerConfigAuth();
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const emailDigitado = String(dados.get("email") ?? "")
    .trim()
    .toLowerCase();
  const digitada = String(dados.get("senha") ?? "").slice(0, 200);

  const espera = await segundosBloqueado(ip, emailDigitado);
  if (espera > 0) {
    const minutos = Math.ceil(espera / 60);
    return {
      erro:
        minutos <= 1
          ? "Muitas tentativas. Tente de novo em 1 minuto."
          : `Muitas tentativas. Tente de novo em ${minutos} minutos.`,
    };
  }

  // Confere os dois sempre, para não revelar qual dos dois estava errado.
  const emailCerto = iguaisEmTempoConstante(emailDigitado, email);
  const senhaCerta = await senhaConfere(digitada);
  if (!emailCerto || !senhaCerta) {
    await registrarErro(ip, emailDigitado);
    await new Promise((r) => setTimeout(r, 600));
    return { erro: "E-mail ou senha incorretos." };
  }

  await zerarErros(ip, emailDigitado);
  const token = await criarSessao(usuarioId(), h.get("user-agent"));
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    // Na Vercel a requisição chega com x-forwarded-proto=https. O WebKit
    // recusa cookie Secure em http://localhost, então não forçamos ali.
    secure: h.get("x-forwarded-proto") === "https",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_COOKIE_S,
  });
  redirect("/");
}

export async function sair() {
  const jar = await cookies();
  await revogarSessao(jar.get(COOKIE_SESSAO)?.value);
  jar.delete(COOKIE_SESSAO);
  redirect("/entrar");
}
