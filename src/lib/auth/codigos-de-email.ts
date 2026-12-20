import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

export type Finalidade = "cadastro" | "senha";
export const CODIGO_VALE_S = 10 * 60; // 10 minutos
export const MAX_TENTATIVAS = 5;
const POR_EMAIL_NA_HORA = 3;
const POR_IP_NA_HORA = 10;

// O id da linha entra no hash: o mesmo código em duas linhas gera hashes diferentes.
const hashDoCodigo = (id: string, codigo: string) =>
  createHash("sha256").update(`${id}:${codigo}`).digest("hex");

/** Quantos códigos já foram pedidos na última hora (limita o envio de e-mails). */
export async function passouDoLimite(ip: string, email: string, agora = new Date()) {
  const desde = new Date(agora.getTime() - 3600 * 1000);
  const [porEmail, porIp] = await Promise.all([
    db.emailCode.count({ where: { email, createdAt: { gte: desde } } }),
    db.emailCode.count({ where: { ip, createdAt: { gte: desde } } }),
  ]);
  return porEmail >= POR_EMAIL_NA_HORA || porIp >= POR_IP_NA_HORA;
}

/** Gera um código de 6 dígitos. Um novo código cancela os anteriores do mesmo e-mail e finalidade. */
export async function criarCodigo(
  email: string,
  finalidade: Finalidade,
  ip: string,
  passwordHash: string | null,
  agora = new Date(),
): Promise<string> {
  const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.emailCode.updateMany({
    where: { email, purpose: finalidade, usedAt: null },
    data: { usedAt: agora },
  });
  const linha = await db.emailCode.create({
    data: {
      email,
      purpose: finalidade,
      codeHash: "pendente",
      passwordHash,
      ip: ip.slice(0, 64),
      createdAt: agora,
      expiresAt: new Date(agora.getTime() + CODIGO_VALE_S * 1000),
    },
  });
  await db.emailCode.update({
    where: { id: linha.id },
    data: { codeHash: hashDoCodigo(linha.id, codigo) },
  });
  // Arruma a casa: códigos com mais de 2 dias não servem mais.
  await db.emailCode.deleteMany({
    where: { createdAt: { lt: new Date(agora.getTime() - 48 * 3600 * 1000) } },
  });
  return codigo;
}

export type ResultadoDoCodigo =
  | { ok: true; passwordHash: string | null }
  | { ok: false; motivo: "errado" | "vencido" | "tentativas" };

/** Confere o código digitado. Certo: gasta o código (só funciona uma vez). */
export async function conferirCodigo(
  email: string,
  finalidade: Finalidade,
  codigo: string,
  agora = new Date(),
): Promise<ResultadoDoCodigo> {
  const linha = await db.emailCode.findFirst({
    where: { email, purpose: finalidade, usedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!linha || linha.expiresAt <= agora) return { ok: false, motivo: "vencido" };
  if (linha.attempts >= MAX_TENTATIVAS) return { ok: false, motivo: "tentativas" };

  // Conta a tentativa antes de comparar, e só se ainda houver tentativas (dois palpites
  // ao mesmo tempo não furam o limite).
  const contou = await db.emailCode.updateMany({
    where: { id: linha.id, usedAt: null, attempts: { lt: MAX_TENTATIVAS } },
    data: { attempts: { increment: 1 } },
  });
  if (contou.count !== 1) return { ok: false, motivo: "tentativas" };

  const esperado = Buffer.from(linha.codeHash);
  const recebido = Buffer.from(hashDoCodigo(linha.id, codigo.replace(/\D/g, "")));
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) {
    return { ok: false, motivo: "errado" };
  }
  const gastou = await db.emailCode.updateMany({
    where: { id: linha.id, usedAt: null },
    data: { usedAt: agora },
  });
  if (gastou.count !== 1) return { ok: false, motivo: "vencido" };
  return { ok: true, passwordHash: linha.passwordHash };
}
