import "server-only";
import { db } from "@/lib/db";
import { contaHoje } from "@/lib/rules/habitos";
import { diaDaSemanaDe, diaLocal, instanteLocal, somarDias } from "@/lib/rules/dia";
import { blocosCumpridos } from "@/lib/rules/fechamento";
import type { Bloco } from "@/lib/rules/rotina";
import { deveDestravar, sequenciaFirme } from "@/lib/rules/trilha";
import {
  carregarContexto,
  deColunaDate,
  ehViolacaoDeUnicidade,
  paraColunaDate,
  type Ctx,
} from "./base";

type Origem = "usuario" | "automatico";

export function paraBloco(b: {
  id: string;
  name: string;
  startMin: number;
  endMin: number;
  weekdays: number[];
  habitId: string | null;
  kind: Bloco["kind"];
}): Bloco {
  return {
    id: b.id,
    name: b.name,
    startMin: b.startMin,
    endMin: b.endMin,
    weekdays: b.weekdays,
    habitId: b.habitId,
    kind: b.kind,
  };
}

/** Hábitos que contavam em `dia` (ativos desde antes do fim daquele dia). */
export async function habitosQueContavam(
  ctx: Pick<Ctx, "userId" | "perfil" | "fuso">,
  dia: string,
) {
  const [ativos, blocosTreino] = await Promise.all([
    db.habit.findMany({
      where: { userId: ctx.userId, status: "ativo" },
      orderBy: [{ activatedAt: "asc" }, { id: "asc" }],
    }),
    db.routineBlock.findMany({
      where: { userId: ctx.userId, kind: "treino", habitId: { not: null } },
      select: { habitId: true },
    }),
  ]);
  const idsDeTreino = new Set(blocosTreino.map((b) => b.habitId as string));
  const diaSemana = diaDaSemanaDe(dia);
  return ativos.filter(
    (h) =>
      (!h.activatedAt || diaLocal(h.activatedAt, ctx.fuso) <= dia) &&
      contaHoje(h.id, diaSemana, ctx.perfil.restWeekday, idsDeTreino),
  );
}

/**
 * Cria o registro imutável de um dia. Se já existir, devolve o que existe.
 * `minutoDoFechamento` só importa para blocos sem hábito ligado.
 * `itens`: a done-list exata (fechamento manual) ou `null` para usar as notas do dia
 * (fechamento automático). Em qualquer caso, as notas do dia são apagadas na mesma
 * transação: depois de fechar, a única fonte é `day_closes.done_list`.
 */
export async function criarFechamento(
  ctx: Pick<Ctx, "userId" | "perfil" | "fuso">,
  dia: string,
  origem: Origem,
  itens: string[] | null,
  minutoDoFechamento: number,
  agora: Date,
) {
  const date = paraColunaDate(dia);
  const [habitos, checkins, blocos, anteriores] = await Promise.all([
    habitosQueContavam(ctx, dia),
    db.habitCheckin.findMany({ where: { userId: ctx.userId, date, done: true } }),
    db.routineBlock.findMany({ where: { userId: ctx.userId } }),
    db.dayClose.findMany({
      where: { userId: ctx.userId, date: { lt: date } },
      select: { date: true, firm: true },
    }),
  ]);

  const feitosIds = new Set(checkins.map((c) => c.habitId));
  const habitosFeitos = habitos.filter((h) => feitosIds.has(h.id)).length;
  const firm = habitos.length > 0 && habitosFeitos === habitos.length;
  const doDia = blocos
    .filter((b) => b.weekdays.includes(diaDaSemanaDe(dia)))
    .map(paraBloco);
  const blocosConta = blocosCumpridos(doDia, feitosIds, minutoDoFechamento);
  const sequencia = firm
    ? sequenciaFirme([
        ...anteriores.map((a) => ({ date: deColunaDate(a.date), firm: a.firm })),
        { date: dia, firm },
      ])
    : 0;

  try {
    return await db.$transaction(async (tx) => {
      const notas =
        itens === null
          ? await tx.note.findMany({
              where: { userId: ctx.userId, date },
              orderBy: { createdAt: "asc" },
            })
          : [];
      const criado = await tx.dayClose.create({
        data: {
          userId: ctx.userId,
          date,
          habitsDone: habitosFeitos,
          habitsTotal: habitos.length,
          firm,
          blocksDone: blocosConta.feitos,
          blocksTotal: blocosConta.total,
          doneList: itens ?? notas.map((n) => n.text),
          spentCents: 0, // vem do Meu Bolso na Fase 6
          streakAfter: sequencia,
          closedBy: origem,
          closedAt: agora,
        },
      });
      await tx.note.deleteMany({
        where:
          itens === null
            ? { id: { in: notas.map((n) => n.id) } }
            : { userId: ctx.userId, date },
      });
      return criado;
    });
  } catch (e) {
    if (!ehViolacaoDeUnicidade(e)) throw e;
    return db.dayClose.findUniqueOrThrow({
      where: { userId_date: { userId: ctx.userId, date } },
    });
  }
}

/** Dias passados sem fechamento fecham sozinhos, com o que estava marcado. */
export async function fecharDiasPendentes(ctx: Ctx): Promise<number> {
  const ultimo = await db.dayClose.findFirst({
    where: { userId: ctx.userId },
    orderBy: { date: "desc" },
  });
  let dia = ultimo
    ? somarDias(deColunaDate(ultimo.date), 1)
    : diaLocal(ctx.perfil.createdAt, ctx.fuso);
  let criados = 0;
  while (dia < ctx.dia && criados < 62) {
    await criarFechamento(ctx, dia, "automatico", null, 1440, ctx.instante);
    dia = somarDias(dia, 1);
    criados += 1;
  }
  return criados;
}

/** Corrige a numeração da fila (1, 2, 3…) depois de entrar ou sair alguém. */
export async function compactarFila(tx: Pick<typeof db, "habit">, userId: string) {
  const fila = await tx.habit.findMany({
    where: { userId, status: "fila" },
    orderBy: { queuePosition: "asc" },
  });
  for (let i = 0; i < fila.length; i++) {
    if (fila[i].queuePosition !== i + 1) {
      await tx.habit.update({
        where: { id: fila[i].id },
        data: { queuePosition: i + 1 },
      });
    }
  }
}

export async function progressoDoDestrave(
  ctx: Pick<Ctx, "userId" | "fuso">,
  cliente: Pick<typeof db, "habit" | "dayClose"> = db,
) {
  const ativos = await cliente.habit.findMany({
    where: { userId: ctx.userId, status: "ativo" },
    select: { activatedAt: true },
  });
  const datas = ativos
    .map((h) => (h.activatedAt ? diaLocal(h.activatedAt, ctx.fuso) : null))
    .filter((d): d is string => d !== null);
  const desde = datas.length ? datas.sort().at(-1)! : null;
  const fechamentos = await cliente.dayClose.findMany({
    where: { userId: ctx.userId },
    select: { date: true, firm: true },
  });
  return {
    desde,
    progresso: sequenciaFirme(
      fechamentos.map((f) => ({ date: deColunaDate(f.date), firm: f.firm })),
      desde,
    ),
  };
}

/**
 * Na manhã seguinte ao 7º dia firme, o próximo hábito entra nos ativos.
 * Registra o aviso de destrave como pendente (o envio sai às 07:00).
 */
export async function aplicarDestrave(ctx: Ctx) {
  const ultimo = await db.dayClose.findFirst({
    where: { userId: ctx.userId },
    orderBy: { date: "desc" },
    select: { date: true },
  });
  if (!ultimo || !(ctx.dia > deColunaDate(ultimo.date))) return null;
  if (!deveDestravar((await progressoDoDestrave(ctx)).progresso)) return null;

  return db.$transaction(async (tx) => {
    // Impede que duas execuções simultâneas destravem dois hábitos.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('seudia-destrave'))`;
    const novamente = await progressoDoDestrave(ctx, tx);
    if (!deveDestravar(novamente.progresso)) return null;

    const alvo =
      (await tx.habit.findFirst({ where: { userId: ctx.userId, status: "proximo" } })) ??
      (await tx.habit.findFirst({
        where: { userId: ctx.userId, status: "fila" },
        orderBy: { queuePosition: "asc" },
      }));
    if (!alvo) return null;

    await tx.habit.update({
      where: { id: alvo.id },
      data: { status: "ativo", activatedAt: ctx.instante, queuePosition: null },
    });
    const cabeca = await tx.habit.findFirst({
      where: { userId: ctx.userId, status: "fila" },
      orderBy: { queuePosition: "asc" },
    });
    const temProximo = await tx.habit.count({
      where: { userId: ctx.userId, status: "proximo" },
    });
    if (cabeca && temProximo === 0) {
      await tx.habit.update({
        where: { id: cabeca.id },
        data: { status: "proximo", queuePosition: null },
      });
    }
    await compactarFila(tx, ctx.userId);
    await tx.notificationLog.create({
      data: {
        userId: ctx.userId,
        kind: "destrave",
        refId: alvo.id,
        scheduledFor: instanteLocal(ctx.dia, 7 * 60, ctx.fuso),
        sentAt: null,
      },
    });
    return alvo;
  });
}

/** Tudo que precisa estar em dia antes de mostrar ou calcular qualquer coisa. */
export async function executarManutencao(instante: Date = new Date(), userId?: string) {
  const ctx = await carregarContexto(instante, userId);
  const fechados = await fecharDiasPendentes(ctx);
  const destravado = await aplicarDestrave(ctx);
  return { ctx, fechados, destravado };
}
