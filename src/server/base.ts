import "server-only";
import type { User } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { diaDaSemana, diaLocal, minutosDoDia } from "@/lib/rules/dia";
import { usuarioId } from "./usuario";

export type Ctx = {
  userId: string;
  perfil: User;
  fuso: string;
  /** Hoje, AAAA-MM-DD, no fuso do perfil. */
  dia: string;
  diaSemana: number;
  minutos: number;
  instante: Date;
};

export type Resultado<T = object> = ({ ok: true } & T) | { ok: false; motivo: string };

/** Um dia AAAA-MM-DD vira a data que o Postgres guarda em colunas `date`. */
export const paraColunaDate = (dia: string) => new Date(`${dia}T00:00:00.000Z`);
export const deColunaDate = (d: Date) => d.toISOString().slice(0, 10);

/** `userId` só é passado por quem roda sem sessão (o agendador de avisos); no resto vem da sessão. */
export async function carregarContexto(
  instante: Date = new Date(),
  userId?: string,
): Promise<Ctx> {
  userId ??= await usuarioId();
  const perfil = await db.user.findUnique({ where: { id: userId } });
  if (!perfil) throw new Error("Usuário não encontrado. Rode `npm run db:seed`.");
  const fuso = perfil.timezone;
  return {
    userId,
    perfil,
    fuso,
    dia: diaLocal(instante, fuso),
    diaSemana: diaDaSemana(instante, fuso),
    minutos: minutosDoDia(instante, fuso),
    instante,
  };
}

export async function diaEstaFechado(userId: string, dia: string): Promise<boolean> {
  const n = await db.dayClose.count({ where: { userId, date: paraColunaDate(dia) } });
  return n > 0;
}

export const ehViolacaoDeUnicidade = (e: unknown) =>
  typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";

export const MOTIVO_DIA_FECHADO = "O dia já foi fechado.";
