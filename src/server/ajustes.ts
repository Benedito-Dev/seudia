import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { COOKIE_SESSAO } from "@/lib/auth/sessao";
import { idDaSessao, revogarTodas } from "@/lib/auth/sessoes";
import { carregarContexto, type Resultado } from "./base";

export type Ajustes = {
  parceiro: string;
  telefone: string;
  enviarRelatorio: boolean;
  avisarBlocos: boolean;
  avisarAgua: boolean;
  fecharAs: number;
  descanso: number;
  tema: "sistema" | "claro" | "escuro";
  assinaturas: number;
  /** Outros aparelhos com sessão aberta (sem contar este). */
  outrosAparelhos: number;
};

export async function verAjustes(): Promise<Ajustes> {
  const ctx = await carregarContexto();
  const atual = await idDaSessao((await cookies()).get(COOKIE_SESSAO)?.value);
  const p = ctx.perfil;
  return {
    parceiro: p.partnerName ?? "",
    telefone: p.partnerPhone ?? "",
    enviarRelatorio: p.sendReport,
    avisarBlocos: p.notifyBlocks,
    avisarAgua: p.notifyWater,
    fecharAs: p.closeMin,
    descanso: p.restWeekday,
    tema: p.theme,
    assinaturas: await db.pushSubscription.count({ where: { userId: ctx.userId } }),
    outrosAparelhos: await db.session.count({
      where: {
        userId: ctx.userId,
        expiresAt: { gt: new Date() },
        ...(atual ? { id: { not: atual } } : {}),
      },
    }),
  };
}

export type MudancaDeAjustes = Partial<Omit<Ajustes, "assinaturas">>;

const HORAS_DE_FECHAR = [21 * 60, 22 * 60, 23 * 60, 0];

export async function salvarAjustes(m: MudancaDeAjustes): Promise<Resultado> {
  const ctx = await carregarContexto();
  const data: Record<string, unknown> = {};

  if (m.parceiro !== undefined) {
    if (m.parceiro.length > 60) return { ok: false, motivo: "O nome é longo demais." };
    data.partnerName = m.parceiro.trim() || null;
  }
  if (m.telefone !== undefined) {
    const digitos = m.telefone.replace(/\D/g, "");
    if (digitos && (digitos.length < 10 || digitos.length > 13)) {
      return { ok: false, motivo: "Digite o número com DDD." };
    }
    data.partnerPhone = digitos || null;
  }
  if (m.enviarRelatorio !== undefined) data.sendReport = m.enviarRelatorio;
  if (m.avisarBlocos !== undefined) data.notifyBlocks = m.avisarBlocos;
  if (m.avisarAgua !== undefined) data.notifyWater = m.avisarAgua;
  if (m.fecharAs !== undefined) {
    if (!HORAS_DE_FECHAR.includes(m.fecharAs))
      return { ok: false, motivo: "Horário inválido." };
    data.closeMin = m.fecharAs;
  }
  if (m.descanso !== undefined) {
    if (!Number.isInteger(m.descanso) || m.descanso < 0 || m.descanso > 6) {
      return { ok: false, motivo: "Dia inválido." };
    }
    data.restWeekday = m.descanso;
  }
  if (m.tema !== undefined) {
    if (!["sistema", "claro", "escuro"].includes(m.tema))
      return { ok: false, motivo: "Tema inválido." };
    data.theme = m.tema;
  }

  await db.user.update({ where: { id: ctx.userId }, data });

  // O bloco "Fechar o dia" da Rotina acompanha o horário escolhido (30 min de duração).
  if (m.fecharAs !== undefined) {
    const inicio = m.fecharAs === 0 ? 1410 : m.fecharAs;
    await db.routineBlock.updateMany({
      where: { userId: ctx.userId, kind: "fechar" },
      data: { startMin: inicio, endMin: inicio + 30 },
    });
  }
  return { ok: true };
}

/** Fecha a sessão de todos os outros aparelhos; este continua aberto. */
export async function sairDeTodosOsOutros(): Promise<Resultado> {
  const ctx = await carregarContexto();
  const atual = await idDaSessao((await cookies()).get(COOKIE_SESSAO)?.value);
  await revogarTodas(ctx.userId, atual ?? undefined);
  return { ok: true };
}
