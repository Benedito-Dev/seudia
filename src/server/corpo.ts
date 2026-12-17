import "server-only";
import { db } from "@/lib/db";
import {
  carregarContexto,
  diaEstaFechado,
  MOTIVO_DIA_FECHADO,
  paraColunaDate,
  type Ctx,
  type Resultado,
} from "./base";
import { somarDias } from "@/lib/rules/dia";

const SLOTS = ["cafe", "almoco", "lanche", "jantar"] as const;
export type Slot = (typeof SLOTS)[number];
export const ehSlot = (s: unknown): s is Slot => SLOTS.includes(s as Slot);

export async function serieDoDia(userId: string, dia: string) {
  const d = paraColunaDate(dia);
  return db.workoutExercise.findMany({
    where: {
      userId,
      validFrom: { lte: d },
      OR: [{ validUntil: null }, { validUntil: { gte: d } }],
    },
    orderBy: { position: "asc" },
  });
}

/** Treino e água marcam o hábito ligado sozinhos, e desmarcam se voltar atrás. */
export async function sincronizarHabitosAuto(
  ctx: Pick<Ctx, "userId" | "perfil" | "dia">,
) {
  const date = paraColunaDate(ctx.dia);
  const [serie, feitos, agua, habitos] = await Promise.all([
    serieDoDia(ctx.userId, ctx.dia),
    db.workoutLog.findMany({
      where: { userId: ctx.userId, date, isExtra: false, done: true },
      select: { exerciseId: true },
    }),
    db.waterLog.findUnique({ where: { userId_date: { userId: ctx.userId, date } } }),
    db.habit.findMany({
      where: { userId: ctx.userId, status: "ativo", autoSource: { not: null } },
    }),
  ]);
  const idsFeitos = new Set(feitos.map((f) => f.exerciseId));
  const treinoCompleto = serie.length > 0 && serie.every((e) => idsFeitos.has(e.id));
  const metaBatida = (agua?.cups ?? 0) >= ctx.perfil.waterGoalCups;

  for (const h of habitos) {
    const done = h.autoSource === "treino" ? treinoCompleto : metaBatida;
    await db.habitCheckin.upsert({
      where: { habitId_date: { habitId: h.id, date } },
      create: { userId: ctx.userId, habitId: h.id, date, done },
      update: { done },
    });
  }
}

export async function verCorpo(instante: Date = new Date()) {
  const ctx = await carregarContexto(instante);
  const date = paraColunaDate(ctx.dia);
  const [serie, logs, agua, refeicoes, fechado] = await Promise.all([
    serieDoDia(ctx.userId, ctx.dia),
    db.workoutLog.findMany({
      where: { userId: ctx.userId, date },
      orderBy: { createdAt: "asc" },
    }),
    db.waterLog.findUnique({ where: { userId_date: { userId: ctx.userId, date } } }),
    db.meal.findMany({ where: { userId: ctx.userId, date } }),
    diaEstaFechado(ctx.userId, ctx.dia),
  ]);
  const feitos = new Set(
    logs.filter((l) => !l.isExtra && l.done).map((l) => l.exerciseId),
  );
  return {
    dia: ctx.dia,
    diaSemana: ctx.diaSemana,
    descanso: ctx.diaSemana === ctx.perfil.restWeekday,
    restWeekday: ctx.perfil.restWeekday,
    fechado,
    serie: serie.map((e) => ({
      id: e.id,
      nome: e.name,
      meta: e.target,
      unidade: e.unit,
      passo: e.step,
      feito: feitos.has(e.id),
    })),
    extras: logs
      .filter((l) => l.isExtra)
      .map((l) => ({ id: l.id, nome: l.name, minutos: l.value ?? 0 })),
    agua: {
      copos: agua?.cups ?? 0,
      meta: ctx.perfil.waterGoalCups,
      copoMl: ctx.perfil.cupMl,
    },
    refeicoes: Object.fromEntries(
      refeicoes.map((r) => [
        r.slot,
        { descricao: r.description, hora: r.eatenAt ? r.eatenAt.toISOString() : null },
      ]),
    ) as Record<string, { descricao: string; hora: string | null }>,
    fuso: ctx.fuso,
  };
}

export type Corpo = Awaited<ReturnType<typeof verCorpo>>;

export async function resumoDoCorpo(ctx: Ctx) {
  const date = paraColunaDate(ctx.dia);
  const [serie, feitos, refeicoes] = await Promise.all([
    serieDoDia(ctx.userId, ctx.dia),
    db.workoutLog.count({
      where: { userId: ctx.userId, date, isExtra: false, done: true },
    }),
    db.meal.count({ where: { userId: ctx.userId, date } }),
  ]);
  return {
    treinoFeitos: Math.min(feitos, serie.length),
    treinoTotal: serie.length,
    refeicoes,
  };
}

async function ctxAberto(): Promise<{ ctx: Ctx } | { erro: string }> {
  const ctx = await carregarContexto();
  if (await diaEstaFechado(ctx.userId, ctx.dia)) return { erro: MOTIVO_DIA_FECHADO };
  return { ctx };
}

export async function marcarExercicio(
  exercicioId: string,
  feito: boolean,
): Promise<Resultado> {
  const a = await ctxAberto();
  if ("erro" in a) return { ok: false, motivo: a.erro };
  const { ctx } = a;
  const serie = await serieDoDia(ctx.userId, ctx.dia);
  const ex = serie.find((e) => e.id === exercicioId);
  if (!ex) return { ok: false, motivo: "Esse exercício não está na série de hoje." };

  const date = paraColunaDate(ctx.dia);
  const existente = await db.workoutLog.findFirst({
    where: { userId: ctx.userId, date, exerciseId: ex.id },
  });
  if (existente) {
    await db.workoutLog.update({
      where: { id: existente.id },
      data: { done: feito, value: feito ? ex.target : null },
    });
  } else {
    await db.workoutLog.create({
      data: {
        userId: ctx.userId,
        date,
        exerciseId: ex.id,
        name: ex.name,
        value: feito ? ex.target : null,
        done: feito,
      },
    });
  }
  await sincronizarHabitosAuto(ctx);
  return { ok: true };
}

export async function definirCopos(copos: number): Promise<Resultado> {
  const a = await ctxAberto();
  if ("erro" in a) return { ok: false, motivo: a.erro };
  const { ctx } = a;
  const n = Math.round(copos);
  if (!Number.isFinite(n) || n < 0 || n > ctx.perfil.waterGoalCups + 4) {
    return { ok: false, motivo: "Quantidade de copos inválida." };
  }
  const date = paraColunaDate(ctx.dia);
  await db.waterLog.upsert({
    where: { userId_date: { userId: ctx.userId, date } },
    create: { userId: ctx.userId, date, cups: n },
    update: { cups: n },
  });
  await sincronizarHabitosAuto(ctx);
  return { ok: true };
}

export async function ajustarMetaDeAgua(
  metaCopos: number,
  copoMl: number,
): Promise<Resultado> {
  const a = await ctxAberto();
  if ("erro" in a) return { ok: false, motivo: a.erro };
  const { ctx } = a;
  if (!Number.isInteger(metaCopos) || metaCopos < 2 || metaCopos > 16) {
    return { ok: false, motivo: "A meta vai de 2 a 16 copos." };
  }
  if (![200, 250, 300].includes(copoMl))
    return { ok: false, motivo: "Tamanho de copo inválido." };
  const perfil = await db.profile.update({
    where: { userId: ctx.userId },
    data: { waterGoalCups: metaCopos, cupMl: copoMl },
  });
  await sincronizarHabitosAuto({ ...ctx, perfil });
  return { ok: true };
}

export async function salvarRefeicao(
  slot: string,
  descricao: string,
): Promise<Resultado> {
  const a = await ctxAberto();
  if ("erro" in a) return { ok: false, motivo: a.erro };
  const { ctx } = a;
  const texto = descricao.trim();
  if (!ehSlot(slot)) return { ok: false, motivo: "Refeição inválida." };
  if (!texto || texto.length > 300)
    return { ok: false, motivo: "Escreva o que você comeu." };
  const date = paraColunaDate(ctx.dia);
  await db.meal.upsert({
    where: { userId_date_slot: { userId: ctx.userId, date, slot } },
    create: { userId: ctx.userId, date, slot, description: texto, eatenAt: ctx.instante },
    update: { description: texto, eatenAt: ctx.instante },
  });
  return { ok: true };
}

export async function registrarExtra(nome: string, minutos: number): Promise<Resultado> {
  const a = await ctxAberto();
  if ("erro" in a) return { ok: false, motivo: a.erro };
  const { ctx } = a;
  const n = nome.trim();
  const m = Math.round(minutos);
  if (!n || n.length > 40)
    return { ok: false, motivo: "Escolha ou escreva o que você fez." };
  if (!Number.isFinite(m) || m < 1 || m > 600)
    return { ok: false, motivo: "Duração inválida." };
  // Extra é exceção: fica registrado no dia, sem mexer na série nem no hábito.
  await db.workoutLog.create({
    data: {
      userId: ctx.userId,
      date: paraColunaDate(ctx.dia),
      name: n,
      value: m,
      isExtra: true,
      done: true,
    },
  });
  return { ok: true };
}

export async function salvarNota(texto: string): Promise<Resultado> {
  const a = await ctxAberto();
  if ("erro" in a) return { ok: false, motivo: a.erro };
  const { ctx } = a;
  const t = texto.trim();
  if (!t || t.length > 500) return { ok: false, motivo: "Escreva a nota primeiro." };
  await db.note.create({
    data: { userId: ctx.userId, date: paraColunaDate(ctx.dia), text: t },
  });
  return { ok: true };
}

export type ItemDeSerie = {
  nome: string;
  meta: number;
  unidade: "repeticoes" | "minutos";
  passo: number;
};

/**
 * Editar a série vale a partir de amanhã: as versões de hoje terminam hoje e
 * uma versão nova começa amanhã. Editar duas vezes no mesmo dia substitui a
 * versão de amanhã em vez de empilhar.
 */
export async function editarSerie(itens: ItemDeSerie[]): Promise<Resultado> {
  const ctx = await carregarContexto();
  if (itens.length < 1 || itens.length > 12) {
    return { ok: false, motivo: "A série precisa ter de 1 a 12 exercícios." };
  }
  for (const i of itens) {
    const nome = i.nome.trim();
    if (!nome || nome.length > 40)
      return { ok: false, motivo: "Cada exercício precisa de um nome." };
    if (!Number.isInteger(i.meta) || i.meta < 1 || i.meta > 999) {
      return { ok: false, motivo: "Meta inválida." };
    }
    if (i.unidade !== "repeticoes" && i.unidade !== "minutos") {
      return { ok: false, motivo: "Unidade inválida." };
    }
  }
  const hoje = paraColunaDate(ctx.dia);
  const amanha = paraColunaDate(somarDias(ctx.dia, 1));

  await db.$transaction(async (tx) => {
    await tx.workoutExercise.deleteMany({
      where: { userId: ctx.userId, validFrom: { gt: hoje } },
    });
    await tx.workoutExercise.updateMany({
      where: {
        userId: ctx.userId,
        validFrom: { lte: hoje },
        OR: [{ validUntil: null }, { validUntil: { gt: hoje } }],
      },
      data: { validUntil: hoje },
    });
    await tx.workoutExercise.createMany({
      data: itens.map((i, position) => ({
        userId: ctx.userId,
        name: i.nome.trim(),
        target: i.meta,
        unit: i.unidade,
        step: Math.max(1, Math.min(50, Math.round(i.passo) || 1)),
        position,
        validFrom: amanha,
      })),
    });
  });
  return { ok: true };
}
