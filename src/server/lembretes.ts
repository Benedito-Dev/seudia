import "server-only";
import { db } from "@/lib/db";
import { avisosNoMinuto } from "@/lib/rules/avisos";
import { instanteLocal } from "@/lib/rules/dia";
import { diaEstaFechado, ehViolacaoDeUnicidade } from "./base";
import { paraBloco, executarManutencao } from "./manutencao";
import { lerCopos, serieDoDia } from "./corpo";
import { enviarParaTodos, type Enviador } from "./push";

const TITULO = "Seu Dia";

/**
 * Roda a cada minuto (ou a cada 5). Procura os avisos devidos na janela dos
 * últimos `janelaMin` minutos, para não perder nenhum se o agendador atrasar,
 * e usa o notification_log para nunca mandar o mesmo aviso duas vezes.
 */
export async function enviarLembretes(
  instante: Date = new Date(),
  enviar: Enviador = enviarParaTodos,
  janelaMin = 5,
) {
  const usuarios = await db.user.findMany({ select: { id: true } });
  const enviados: string[] = [];
  let minuto = 0;
  for (const u of usuarios) {
    try {
      const r = await enviarLembretesDoUsuario(u.id, instante, enviar, janelaMin);
      minuto = r.minuto;
      enviados.push(...r.enviados);
    } catch (e) {
      // Um usuário com problema não pode travar os avisos dos outros.
      console.error(e);
    }
  }
  return { minuto, enviados };
}

export async function enviarLembretesDoUsuario(
  userId: string,
  instante: Date,
  enviar: Enviador,
  janelaMin: number,
) {
  const { ctx } = await executarManutencao(instante, userId);
  const [blocos, serie, copos, fechado, pendentes] = await Promise.all([
    db.routineBlock.findMany({ where: { userId: ctx.userId } }),
    serieDoDia(ctx.userId, ctx.dia),
    lerCopos(ctx.userId, ctx.dia),
    diaEstaFechado(ctx.userId, ctx.dia),
    db.notificationLog.findMany({
      where: { userId: ctx.userId, kind: "destrave", sentAt: null },
      orderBy: { scheduledFor: "asc" },
    }),
  ]);
  const habitosDestrave = pendentes.length
    ? await db.habit.findMany({ where: { id: { in: pendentes.map((p) => p.refId) } } })
    : [];
  const destraves = habitosDestrave.map((h) => ({ id: h.id, nome: h.name }));

  const lembretes = Object.fromEntries(blocos.map((b) => [b.id, b.reminderOffset]));
  const lista = blocos.map(paraBloco);
  const enviados: string[] = [];

  // Do minuto atual para trás: se o agendador pulou um minuto, ainda pegamos.
  for (let atras = 0; atras < janelaMin; atras++) {
    const minuto = ctx.minutos - atras;
    if (minuto < 0) break;
    const avisos = avisosNoMinuto({
      minuto,
      diaSemana: ctx.diaSemana,
      blocos: lista,
      notifyBlocks: ctx.perfil.notifyBlocks,
      notifyWater: ctx.perfil.notifyWater,
      closeMin: ctx.perfil.closeMin,
      restWeekday: ctx.perfil.restWeekday,
      copos,
      metaCopos: ctx.perfil.waterGoalCups,
      exerciciosDeHoje: serie.length,
      diaFechado: fechado,
      destraves,
      lembretes,
    });
    for (const a of avisos) {
      const agendadoPara = instanteLocal(ctx.dia, a.agendadoMin, ctx.fuso);
      let linha;
      try {
        linha = await db.notificationLog.create({
          data: {
            userId: ctx.userId,
            kind: a.kind,
            refId: a.refId,
            scheduledFor: agendadoPara,
            sentAt: null,
          },
        });
      } catch (e) {
        if (!ehViolacaoDeUnicidade(e)) throw e;
        // Já existe. Só reenvia se for destrave ainda pendente (criado pela manutenção).
        if (a.kind !== "destrave") continue;
        linha = await db.notificationLog.findFirst({
          where: { userId: ctx.userId, kind: "destrave", refId: a.refId, sentAt: null },
        });
        if (!linha) continue;
      }
      const r = await enviar(ctx.userId, {
        titulo: TITULO,
        corpo: a.corpo,
        url: a.url,
        tag: `${a.kind}-${a.refId}`,
      });
      await db.notificationLog.update({
        where: { id: linha.id },
        data: { sentAt: new Date() },
      });
      enviados.push(`${a.kind}:${a.corpo}:${r.enviados}`);
    }
  }
  return { minuto: ctx.minutos, enviados };
}
