import "server-only";
import { db } from "@/lib/db";
import { dataPorExtenso, horaDeFechar, saudacao, somarDias } from "@/lib/rules/dia";
import { arcoDoAnel, contagem } from "@/lib/rules/habitos";
import { podeEditarDoneList } from "@/lib/rules/fechamento";
import { agora as blocoAgora, type Agora } from "@/lib/rules/rotina";
import {
  carregarContexto,
  diaEstaFechado,
  MOTIVO_DIA_FECHADO,
  paraColunaDate,
  type Resultado,
} from "./base";
import { resumoDoCorpo } from "./corpo";
import { executarManutencao, habitosQueContavam, paraBloco } from "./manutencao";

export type HabitoHoje = {
  id: string;
  nome: string;
  feito: boolean;
  /** Habitos que se marcam sozinhos em Corpo (treino e água). */
  auto: "treino" | "agua" | null;
};

export type Hoje = {
  data: string;
  saudacao: string;
  habitos: HabitoHoje[];
  feitos: number;
  total: number;
  completo: boolean;
  fechado: boolean;
  arco: string;
  agora: Agora;
  corpo: { treinoFeitos: number; treinoTotal: number; refeicoes: number };
  /** Perto da hora de fechar e o dia ainda aberto. */
  convidarParaFechar: boolean;
  /** O dia de ontem fechou sozinho e a done-list ainda pode ser escrita. */
  doneListDeOntemPendente: boolean;
};

export async function verHoje(instante: Date = new Date()): Promise<Hoje> {
  const { ctx } = await executarManutencao(instante);
  const date = paraColunaDate(ctx.dia);

  const habitos = await habitosQueContavam(ctx, ctx.dia);
  const [checkins, blocos, fechado, corpo, ontem] = await Promise.all([
    db.habitCheckin.findMany({
      where: { userId: ctx.userId, date, habitId: { in: habitos.map((h) => h.id) } },
    }),
    db.routineBlock.findMany({ where: { userId: ctx.userId } }),
    diaEstaFechado(ctx.userId, ctx.dia),
    resumoDoCorpo(ctx),
    db.dayClose.findUnique({
      where: {
        userId_date: { userId: ctx.userId, date: paraColunaDate(somarDias(ctx.dia, -1)) },
      },
    }),
  ]);
  const feitosIds = new Set(checkins.filter((c) => c.done).map((c) => c.habitId));

  const lista: HabitoHoje[] = habitos.map((h) => ({
    id: h.id,
    nome: h.name,
    feito: feitosIds.has(h.id),
    auto: h.autoSource,
  }));
  const { feitos, total, completo } = contagem(
    lista.map((h) => ({ id: h.id, done: h.feito })),
  );

  return {
    data: dataPorExtenso(ctx.instante, ctx.fuso),
    saudacao: saudacao(ctx.minutos),
    habitos: lista,
    feitos,
    total,
    completo,
    fechado,
    arco: arcoDoAnel(feitos, total),
    agora: blocoAgora(blocos.map(paraBloco), ctx.diaSemana, ctx.minutos),
    corpo,
    convidarParaFechar: !fechado && ctx.minutos >= horaDeFechar(ctx.perfil.closeMin) - 60,
    doneListDeOntemPendente:
      !!ontem &&
      ontem.doneList.length === 0 &&
      podeEditarDoneList(somarDias(ctx.dia, -1), ctx.dia),
  };
}

/**
 * Marca ou desmarca um hábito de HOJE. Recebe o estado desejado (não "alternar"),
 * então dois toques seguidos não se atropelam. O dia vem do servidor, nunca do
 * cliente: hábito de ontem não pode mais ser marcado.
 */
export async function marcarHabito(
  habitoId: string,
  feito: boolean,
  instante: Date = new Date(),
): Promise<Resultado> {
  const ctx = await carregarContexto(instante);
  if (await diaEstaFechado(ctx.userId, ctx.dia))
    return { ok: false, motivo: MOTIVO_DIA_FECHADO };

  const doDia = await habitosQueContavam(ctx, ctx.dia);
  const habito = doDia.find((h) => h.id === habitoId);
  if (!habito) return { ok: false, motivo: "Esse hábito não está nos de hoje." };
  if (habito.autoSource)
    return { ok: false, motivo: "Esse hábito se marca sozinho em Corpo." };

  const date = paraColunaDate(ctx.dia);
  await db.habitCheckin.upsert({
    where: { habitId_date: { habitId: habitoId, date } },
    create: { userId: ctx.userId, habitId: habitoId, date, done: feito },
    update: { done: feito },
  });
  return { ok: true };
}
