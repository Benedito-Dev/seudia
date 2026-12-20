"use server";

import { headers } from "next/headers";
import { db } from "@/lib/db";
import { abrirSessaoNoNavegador } from "@/lib/auth/cookie";
import { criarCodigo, conferirCodigo, passouDoLimite } from "@/lib/auth/codigos-de-email";
import { hashDaSenha } from "@/lib/auth/senha";
import {
  codigoDigitado,
  emailValido,
  nomeDoEmail,
  normalizarEmail,
  problemaNaSenha,
} from "@/lib/auth/validacao";
import { criarContaInicial } from "@/lib/conta-inicial";
import { ehViolacaoDeUnicidade } from "@/server/base";
import {
  emailDeCodigoDeCadastro,
  emailDeContaExistente,
  enderecoDoApp,
  enviarEmail,
} from "@/server/email";

export type Retorno = { ok: true; nome?: string } | { ok: false; erro: string };

const FALHA_DE_ENVIO = "Não consegui enviar o e-mail agora. Tente de novo.";
const MUITOS_PEDIDOS = "Muitos pedidos de código. Tente de novo mais tarde.";

const ipDaRequisicao = async () =>
  (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

async function enviarCodigoDeCadastro(email: string, passwordHash: string, ip: string) {
  // Se o e-mail já tem conta, o pedido parece igual por fora: quem pede não descobre
  // quem tem conta. Quem tem conta recebe um aviso em vez do código.
  const codigo = await criarCodigo(email, "cadastro", ip, passwordHash);
  const existe = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existe) {
    await enviarEmail({
      para: email,
      ...emailDeContaExistente(`${enderecoDoApp()}/entrar`),
    });
  } else {
    await enviarEmail({ para: email, ...emailDeCodigoDeCadastro(codigo) });
  }
}

/** Passo 1: e-mail e senha. Guarda a senha (em hash) e manda o código. A conta ainda não existe. */
export async function pedirCodigoDeCadastro(
  emailBruto: string,
  senha: string,
): Promise<Retorno> {
  const email = normalizarEmail(emailBruto);
  if (!emailValido(email)) return { ok: false, erro: "Esse e-mail não parece certo." };
  const problema = problemaNaSenha(String(senha ?? ""));
  if (problema) return { ok: false, erro: problema };

  const ip = await ipDaRequisicao();
  if (await passouDoLimite(ip, email)) return { ok: false, erro: MUITOS_PEDIDOS };
  try {
    await enviarCodigoDeCadastro(email, await hashDaSenha(senha), ip);
  } catch (e) {
    console.error(e);
    return { ok: false, erro: FALHA_DE_ENVIO };
  }
  return { ok: true };
}

/** "Reenviar código": usa a senha que já ficou guardada no pedido anterior. */
export async function reenviarCodigoDeCadastro(emailBruto: string): Promise<Retorno> {
  const email = normalizarEmail(emailBruto);
  if (!emailValido(email)) return { ok: false, erro: "Esse e-mail não parece certo." };
  const anterior = await db.emailCode.findFirst({
    where: { email, purpose: "cadastro", passwordHash: { not: null } },
    orderBy: { createdAt: "desc" },
  });
  if (!anterior?.passwordHash)
    return { ok: false, erro: "Volte e preencha e-mail e senha de novo." };
  const ip = await ipDaRequisicao();
  if (await passouDoLimite(ip, email)) return { ok: false, erro: MUITOS_PEDIDOS };
  try {
    await enviarCodigoDeCadastro(email, anterior.passwordHash, ip);
  } catch (e) {
    console.error(e);
    return { ok: false, erro: FALHA_DE_ENVIO };
  }
  return { ok: true };
}

/** Passo 2: o código está certo? Só então a conta nasce, a pessoa entra e vê a animação. */
export async function confirmarCadastro(
  emailBruto: string,
  codigoBruto: string,
): Promise<Retorno> {
  const email = normalizarEmail(emailBruto);
  const codigo = codigoDigitado(codigoBruto);
  if (!emailValido(email) || !codigo) return { ok: false, erro: "Digite os 6 números." };

  const r = await conferirCodigo(email, "cadastro", codigo);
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
  if (!r.passwordHash) return { ok: false, erro: "Peça um código novo." };

  const nome = nomeDoEmail(email);
  let id: string;
  try {
    id = (
      await db.user.create({
        data: { name: nome, email, passwordHash: r.passwordHash },
      })
    ).id;
  } catch (e) {
    if (ehViolacaoDeUnicidade(e)) return { ok: false, erro: "Esse e-mail já tem conta." };
    throw e;
  }
  await criarContaInicial(db, id);
  await abrirSessaoNoNavegador(id);
  return { ok: true, nome };
}
