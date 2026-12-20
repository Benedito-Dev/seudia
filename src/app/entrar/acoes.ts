"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { COOKIE_SESSAO } from "@/lib/auth/sessao";
import { revogarSessao } from "@/lib/auth/sessoes";
import { gastarTempoDeSenha, senhaConfere } from "@/lib/auth/senha";
import { registrarErro, segundosBloqueado, zerarErros } from "@/lib/auth/tentativas";
import { normalizarEmail } from "@/lib/auth/validacao";
import { abrirSessaoNoNavegador } from "@/lib/auth/cookie";

export type EstadoEntrar = { erro: string | null };

export async function entrar(
  _anterior: EstadoEntrar,
  dados: FormData,
): Promise<EstadoEntrar> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const email = normalizarEmail(dados.get("email"));
  const digitada = String(dados.get("senha") ?? "").slice(0, 200);

  const espera = await segundosBloqueado(ip, email);
  if (espera > 0) {
    const minutos = Math.ceil(espera / 60);
    return {
      erro:
        minutos <= 1
          ? "Muitas tentativas. Tente de novo em 1 minuto."
          : `Muitas tentativas. Tente de novo em ${minutos} minutos.`,
    };
  }

  // Sempre gasta o tempo de conferir uma senha, exista a conta ou não.
  const usuario = email ? await db.user.findUnique({ where: { email } }) : null;
  let certo = false;
  if (usuario?.passwordHash) certo = await senhaConfere(usuario.passwordHash, digitada);
  else await gastarTempoDeSenha(digitada);

  if (!usuario || !certo) {
    await registrarErro(ip, email);
    await new Promise((r) => setTimeout(r, 600));
    return { erro: "E-mail ou senha incorretos." };
  }

  await zerarErros(ip, email);
  await abrirSessaoNoNavegador(usuario.id);
  redirect("/");
}

export async function sair() {
  const jar = await cookies();
  await revogarSessao(jar.get(COOKIE_SESSAO)?.value);
  jar.delete(COOKIE_SESSAO);
  redirect("/entrar");
}
