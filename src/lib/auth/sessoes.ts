import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { DURACAO_SESSAO_S, RENOVAR_APOS_S } from "./sessao";

const hashDoToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Cria a sessão e devolve o token (só aqui ele existe por extenso; no banco fica o hash). */
export async function criarSessao(
  userId: string,
  userAgent: string | null,
  agora = new Date(),
): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.session.create({
    data: {
      userId,
      tokenHash: hashDoToken(token),
      userAgent: userAgent?.slice(0, 300) ?? null,
      lastSeenAt: agora,
      expiresAt: new Date(agora.getTime() + DURACAO_SESSAO_S * 1000),
    },
  });
  return token;
}

export type SessaoValida = { userId: string; id: string };

/** Confere o token no banco. Renova a validade se passou mais de uma hora desde o último uso. */
export async function validarSessao(
  token: string | undefined,
  agora = new Date(),
): Promise<SessaoValida | null> {
  if (!token || token.length < 20 || token.length > 100) return null;
  const s = await db.session.findUnique({ where: { tokenHash: hashDoToken(token) } });
  if (!s || s.expiresAt <= agora) return null;
  if (agora.getTime() - s.lastSeenAt.getTime() > RENOVAR_APOS_S * 1000) {
    await db.session.update({
      where: { id: s.id },
      data: {
        lastSeenAt: agora,
        expiresAt: new Date(agora.getTime() + DURACAO_SESSAO_S * 1000),
      },
    });
  }
  return { userId: s.userId, id: s.id };
}

export async function revogarSessao(token: string | undefined) {
  if (!token) return;
  await db.session.deleteMany({ where: { tokenHash: hashDoToken(token) } });
}

export async function revogarTodas(userId: string, exceto?: string) {
  await db.session.deleteMany({
    where: { userId, ...(exceto ? { id: { not: exceto } } : {}) },
  });
}

export async function limparVencidas(agora = new Date()) {
  await db.session.deleteMany({ where: { expiresAt: { lt: agora } } });
}

export const idDaSessao = async (token: string | undefined) =>
  token
    ? ((await db.session.findUnique({ where: { tokenHash: hashDoToken(token) } }))?.id ??
      null)
    : null;
