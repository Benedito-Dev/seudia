import "server-only";
import { db } from "@/lib/db";
import { somarDias } from "@/lib/rules/dia";
import {
  DIAS_PARA_DESTRAVAR,
  diasParaDestravar,
  sequenciaDoHabito,
} from "@/lib/rules/trilha";
import { carregarContexto, deColunaDate, paraColunaDate, type Resultado } from "./base";
import { compactarFila, executarManutencao, progressoDoDestrave } from "./manutencao";

export const AREAS = [
  "Produtividade",
  "Corpo",
  "Mente",
  "Pessoas",
  "Dinheiro",
  "Conhecimento",
] as const;

export type ItemDaTrilha = {
  id: string;
  nome: string;
  area: string | null;
  status: "biblioteca" | "fila" | "proximo" | "ativo" | "pausado";
  posicao: number | null;
  sequencia: number;
};

export async function verTrilha(instante: Date = new Date()) {
  const { ctx } = await executarManutencao(instante);
  const [habitos, checkins, { progresso }] = await Promise.all([
    db.habit.findMany({ where: { userId: ctx.userId }, orderBy: [{ name: "asc" }] }),
    db.habitCheckin.findMany({
      where: {
        userId: ctx.userId,
        done: true,
        date: { gte: paraColunaDate(somarDias(ctx.dia, -120)) },
      },
      select: { habitId: true, date: true },
    }),
    progressoDoDestrave(ctx),
  ]);
  const porHabito = new Map<string, Set<string>>();
  for (const c of checkins) {
    const s = porHabito.get(c.habitId) ?? new Set<string>();
    s.add(deColunaDate(c.date));
    porHabito.set(c.habitId, s);
  }
  const itens: ItemDaTrilha[] = habitos.map((h) => ({
    id: h.id,
    nome: h.name,
    area: h.area,
    status: h.status,
    posicao: h.queuePosition,
    sequencia: sequenciaDoHabito(porHabito.get(h.id) ?? new Set(), ctx.dia),
  }));
  const ativos = itens.filter((i) => i.status === "ativo");
  return {
    ativos,
    proximo: itens.find((i) => i.status === "proximo") ?? null,
    biblioteca: itens.filter((i) => i.status !== "ativo"),
    progresso: Math.min(progresso, DIAS_PARA_DESTRAVAR),
    diasRestantes: diasParaDestravar(progresso),
    total: DIAS_PARA_DESTRAVAR,
  };
}

export async function verHabito(id: string) {
  const ctx = await carregarContexto();
  const h = await db.habit.findFirst({ where: { id, userId: ctx.userId } });
  if (!h) return null;
  return {
    id: h.id,
    nome: h.name,
    area: h.area,
    descricao: h.description,
    status: h.status,
    posicao: h.queuePosition,
    frequencia: h.frequency,
    porSemana: h.perWeek,
    medida: h.measure,
    meta: h.target,
    unidade: h.unit,
    auto: h.autoSource,
  };
}

/** O hábito escolhido vira o próximo destrave. O que estava lá volta ao topo da fila. */
export async function definirComoProximo(id: string): Promise<Resultado> {
  const ctx = await carregarContexto();
  const ok = await db.$transaction(async (tx) => {
    const alvo = await tx.habit.findFirst({ where: { id, userId: ctx.userId } });
    if (!alvo || alvo.status === "ativo" || alvo.status === "pausado") return false;
    const atual = await tx.habit.findFirst({
      where: { userId: ctx.userId, status: "proximo" },
    });
    if (atual?.id === id) return true;
    if (atual) {
      // Tira da frente de todos e devolve ao primeiro lugar da fila.
      await tx.habit.updateMany({
        where: { userId: ctx.userId, status: "fila" },
        data: { queuePosition: { increment: 1 } },
      });
      await tx.habit.update({
        where: { id: atual.id },
        data: { status: "fila", queuePosition: 1 },
      });
    }
    await tx.habit.update({
      where: { id },
      data: { status: "proximo", queuePosition: null },
    });
    await compactarFila(tx, ctx.userId);
    return true;
  });
  return ok ? { ok: true } : { ok: false, motivo: "Esse hábito não pode ser o próximo." };
}

export async function colocarNaFila(id: string): Promise<Resultado> {
  const ctx = await carregarContexto();
  const ok = await db.$transaction(async (tx) => {
    const alvo = await tx.habit.findFirst({ where: { id, userId: ctx.userId } });
    if (!alvo || alvo.status !== "biblioteca") return false;
    const ultimo = await tx.habit.aggregate({
      where: { userId: ctx.userId, status: "fila" },
      _max: { queuePosition: true },
    });
    await tx.habit.update({
      where: { id },
      data: { status: "fila", queuePosition: (ultimo._max.queuePosition ?? 0) + 1 },
    });
    return true;
  });
  return ok ? { ok: true } : { ok: false, motivo: "Esse hábito já está na trilha." };
}

export async function tirarDaFila(id: string): Promise<Resultado> {
  const ctx = await carregarContexto();
  const ok = await db.$transaction(async (tx) => {
    const alvo = await tx.habit.findFirst({ where: { id, userId: ctx.userId } });
    if (!alvo || (alvo.status !== "fila" && alvo.status !== "proximo")) return false;
    await tx.habit.update({
      where: { id },
      data: { status: "biblioteca", queuePosition: null },
    });
    await compactarFila(tx, ctx.userId);
    return true;
  });
  return ok ? { ok: true } : { ok: false, motivo: "Esse hábito não está na fila." };
}

/** Ajuste de meta em minutos (±1, de 1 a 240). Só vale para hábitos medidos em minutos. */
export async function ajustarMeta(id: string, meta: number): Promise<Resultado> {
  const ctx = await carregarContexto();
  const h = await db.habit.findFirst({ where: { id, userId: ctx.userId } });
  if (!h) return { ok: false, motivo: "Hábito não encontrado." };
  if (h.measure === "feito") return { ok: false, motivo: "Esse hábito não tem meta." };
  if (h.autoSource) return { ok: false, motivo: "A meta de água fica em Corpo." };
  if (!Number.isInteger(meta) || meta < 1 || meta > 240) {
    return { ok: false, motivo: "Meta inválida." };
  }
  await db.habit.update({ where: { id }, data: { target: meta } });
  return { ok: true };
}
