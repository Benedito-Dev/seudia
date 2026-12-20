"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { lerConfigAuth } from "@/lib/auth/config";
import {
  COOKIE_SESSAO,
  DURACAO_SESSAO_S,
  criarToken,
  iguaisEmTempoConstante,
} from "@/lib/auth/sessao";

export type EstadoEntrar = { erro: string | null };

// Limite simples de tentativas por IP, em memória. Numa função serverless
// cada instância tem a sua contagem, então isso só freia o chute casual;
// a senha longa é a defesa de verdade.
const MAX_TENTATIVAS = 5;
const JANELA_MS = 15 * 60 * 1000;
const tentativas = new Map<string, { n: number; desde: number }>();

function registrarFalha(ip: string, agora: number): number {
  const atual = tentativas.get(ip);
  if (!atual || agora - atual.desde > JANELA_MS) {
    tentativas.set(ip, { n: 1, desde: agora });
    return 1;
  }
  atual.n += 1;
  return atual.n;
}

function bloqueado(ip: string, agora: number): boolean {
  const atual = tentativas.get(ip);
  if (!atual) return false;
  if (agora - atual.desde > JANELA_MS) {
    tentativas.delete(ip);
    return false;
  }
  return atual.n >= MAX_TENTATIVAS;
}

export async function entrar(
  _anterior: EstadoEntrar,
  dados: FormData,
): Promise<EstadoEntrar> {
  const { email, senha, segredo } = lerConfigAuth();
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const agora = Date.now();

  if (bloqueado(ip, agora)) {
    return { erro: "Muitas tentativas. Tente de novo em alguns minutos." };
  }

  const emailDigitado = String(dados.get("email") ?? "")
    .trim()
    .toLowerCase();
  const digitada = String(dados.get("senha") ?? "");
  // Confere os dois sempre, para não revelar qual dos dois estava errado.
  const emailCerto = iguaisEmTempoConstante(emailDigitado, email);
  const senhaCerta = iguaisEmTempoConstante(digitada, senha);
  if (!emailCerto || !senhaCerta) {
    registrarFalha(ip, agora);
    await new Promise((r) => setTimeout(r, 600));
    return { erro: "E-mail ou senha incorretos." };
  }

  tentativas.delete(ip);
  const token = await criarToken(segredo, Math.floor(agora / 1000));
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    // Na Vercel a requisição chega com x-forwarded-proto=https. O WebKit
    // recusa cookie Secure em http://localhost, então não forçamos ali.
    secure: h.get("x-forwarded-proto") === "https",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SESSAO_S,
  });
  redirect("/");
}

export async function sair() {
  (await cookies()).delete(COOKIE_SESSAO);
  redirect("/entrar");
}
