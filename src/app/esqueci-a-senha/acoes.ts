"use server";

import { headers } from "next/headers";
import { db } from "@/lib/db";
import { conferirCodigo, criarCodigo, passouDoLimite } from "@/lib/auth/codigos-de-email";
import { hashDaSenha } from "@/lib/auth/senha";
import { revogarTodas } from "@/lib/auth/sessoes";
import {
  codigoDigitado,
  emailValido,
  normalizarEmail,
  problemaNaSenha,
} from "@/lib/auth/validacao";
import { emailDeCodigoDeSenha, enviarEmail } from "@/server/email";
import type { Retorno } from "../criar-conta/acoes";

export async function pedirCodigoDeSenha(emailBruto: string): Promise<Retorno> {
  const email = normalizarEmail(emailBruto);
  if (!emailValido(email)) return { ok: false, erro: "Esse e-mail não parece certo." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (await passouDoLimite(ip, email))
    return { ok: false, erro: "Muitos pedidos de código. Tente de novo mais tarde." };
  try {
    // Sem conta, não manda nada, mas o pedido é registrado: a resposta é a mesma.
    const codigo = await criarCodigo(email, "senha", ip, null);
    const existe = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existe) await enviarEmail({ para: email, ...emailDeCodigoDeSenha(codigo) });
  } catch (e) {
    console.error(e);
    return { ok: false, erro: "Não consegui enviar o e-mail agora. Tente de novo." };
  }
  return { ok: true };
}

export async function trocarSenha(
  emailBruto: string,
  codigoBruto: string,
  senha: string,
  confirmacao: string,
): Promise<Retorno> {
  const email = normalizarEmail(emailBruto);
  const codigo = codigoDigitado(codigoBruto);
  if (!emailValido(email) || !codigo) return { ok: false, erro: "Digite os 6 números." };
  // Confere a senha antes do código: erro de digitação não gasta tentativa do código.
  const problema = problemaNaSenha(String(senha ?? ""), String(confirmacao ?? ""));
  if (problema) return { ok: false, erro: problema };

  const r = await conferirCodigo(email, "senha", codigo);
  if (!r.ok) {
    return {
      ok: false,
      erro:
        r.motivo === "errado"
          ? "Código incorreto."
          : r.motivo === "tentativas"
            ? "Muitas tentativas. Peça um código novo."
            : "Esse código venceu. Peça um novo.",
    };
  }
  const usuario = await db.user.findUnique({ where: { email } });
  if (!usuario) return { ok: false, erro: "Peça um código novo." };
  await db.user.update({
    where: { id: usuario.id },
    data: { passwordHash: await hashDaSenha(senha) },
  });
  // Trocou a senha: todos os aparelhos precisam entrar de novo.
  await revogarTodas(usuario.id);
  return { ok: true };
}
