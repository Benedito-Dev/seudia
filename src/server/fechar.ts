import "server-only";
import { db } from "@/lib/db";
import { saudacao, somarDias } from "@/lib/rules/dia";
import { arcoDoAnel } from "@/lib/rules/habitos";
import {
  itensDaDoneList,
  linkDoWhatsapp,
  montarRelatorio,
  podeEditarDoneList,
} from "@/lib/rules/fechamento";
import { diasParaDestravar } from "@/lib/rules/trilha";
import { blocosCumpridos } from "@/lib/rules/fechamento";
import {
  carregarContexto,
  deColunaDate,
  paraColunaDate,
  type Ctx,
  type Resultado,
} from "./base";
import {
  criarFechamento,
  executarManutencao,
  habitosQueContavam,
  paraBloco,
  progressoDoDestrave,
} from "./manutencao";

export type DadosDoFechamento = {
  dia: string;
  saudacao: string;
  fechado: boolean;
  feitos: number;
  total: number;
  arco: string;
  sequencia: number;
  faltando: { id: string; nome: string; auto: "treino" | "agua" | null }[];
  blocos: { feitos: number; total: number };
  gastoCents: number | null;
  doneList: string;
  whatsapp: string | null;
  relatorio: string | null;
  parceiro: string | null;
  enviarRelatorio: boolean;
  diasParaDestravar: number | null;
  podeEditarDoneList: boolean;
};

function textoDaDoneList(itens: string[]) {
  return itens.join("\n");
}

function whatsappDe(ctx: Ctx, relatorio: string) {
  if (!ctx.perfil.sendReport || !ctx.perfil.partnerPhone) return null;
  return linkDoWhatsapp(ctx.perfil.partnerPhone, relatorio);
}

/** Tela de fechar o dia: mostra o dia de hoje, aberto ou já fechado. */
export async function verFechar(instante: Date = new Date()): Promise<DadosDoFechamento> {
  const { ctx } = await executarManutencao(instante);
  const date = paraColunaDate(ctx.dia);
  const fechamento = await db.dayClose.findUnique({
    where: { userId_date: { userId: ctx.userId, date } },
  });
  const progresso = await progressoDoDestrave(ctx);
  const temProximo =
    (await db.habit.count({
      where: { userId: ctx.userId, status: { in: ["proximo", "fila"] } },
    })) > 0;
  const destravar = temProximo ? diasParaDestravar(progresso.progresso) : null;

  if (fechamento) {
    const relatorio = montarRelatorio({
      dia: ctx.dia,
      habitosFeitos: fechamento.habitsDone,
      habitosTotal: fechamento.habitsTotal,
      blocosFeitos: fechamento.blocksDone,
      blocosTotal: fechamento.blocksTotal,
      doneList: fechamento.doneList,
      sequencia: fechamento.streakAfter,
      gastoCents: fechamento.spentCents,
    });
    return {
      dia: ctx.dia,
      saudacao: saudacao(ctx.minutos),
      fechado: true,
      feitos: fechamento.habitsDone,
      total: fechamento.habitsTotal,
      arco: arcoDoAnel(fechamento.habitsDone, fechamento.habitsTotal),
      sequencia: fechamento.streakAfter,
      faltando: [],
      blocos: { feitos: fechamento.blocksDone, total: fechamento.blocksTotal },
      gastoCents: fechamento.spentCents,
      doneList: textoDaDoneList(fechamento.doneList),
      whatsapp: whatsappDe(ctx, relatorio),
      relatorio,
      parceiro: ctx.perfil.partnerName,
      enviarRelatorio: ctx.perfil.sendReport,
      diasParaDestravar: destravar,
      podeEditarDoneList: podeEditarDoneList(ctx.dia, ctx.dia),
    };
  }

  const habitos = await habitosQueContavam(ctx, ctx.dia);
  const [checkins, blocos, notas, anteriores] = await Promise.all([
    db.habitCheckin.findMany({ where: { userId: ctx.userId, date, done: true } }),
    db.routineBlock.findMany({ where: { userId: ctx.userId } }),
    db.note.findMany({
      where: { userId: ctx.userId, date },
      orderBy: { createdAt: "asc" },
    }),
    db.dayClose.findFirst({
      where: { userId: ctx.userId, date: paraColunaDate(somarDias(ctx.dia, -1)) },
    }),
  ]);
  const feitosIds = new Set(checkins.map((c) => c.habitId));
  const feitos = habitos.filter((h) => feitosIds.has(h.id)).length;
  const doDia = blocos.filter((b) => b.weekdays.includes(ctx.diaSemana)).map(paraBloco);
  const firm = habitos.length > 0 && feitos === habitos.length;

  return {
    dia: ctx.dia,
    saudacao: saudacao(ctx.minutos),
    fechado: false,
    feitos,
    total: habitos.length,
    arco: arcoDoAnel(feitos, habitos.length),
    sequencia: firm ? (anteriores?.firm ? anteriores.streakAfter + 1 : 1) : 0,
    faltando: habitos
      .filter((h) => !feitosIds.has(h.id))
      .map((h) => ({ id: h.id, nome: h.name, auto: h.autoSource })),
    blocos: blocosCumpridos(doDia, feitosIds, ctx.minutos),
    gastoCents: null,
    doneList: textoDaDoneList(notas.map((n) => n.text)),
    whatsapp: null,
    relatorio: null,
    parceiro: ctx.perfil.partnerName,
    enviarRelatorio: ctx.perfil.sendReport,
    diasParaDestravar: destravar,
    podeEditarDoneList: true,
  };
}

/** Fecha o dia de hoje. Fechar duas vezes devolve o mesmo fechamento. */
export async function fecharODia(textoDaDoneList: string): Promise<Resultado> {
  const ctx = await carregarContexto();
  if (textoDaDoneList.length > 2000)
    return { ok: false, motivo: "A lista ficou longa demais." };
  const itens = itensDaDoneList(textoDaDoneList);
  if (itens.length > 30) return { ok: false, motivo: "Use até 30 itens na lista." };

  // A done-list digitada aqui substitui as notas soltas do dia: nada se repete.
  const date = paraColunaDate(ctx.dia);
  const existente = await db.dayClose.findUnique({
    where: { userId_date: { userId: ctx.userId, date } },
  });
  if (existente) return { ok: true };

  await db.$transaction([
    db.note.deleteMany({ where: { userId: ctx.userId, date } }),
    ...(itens.length
      ? [
          db.note.createMany({
            data: itens.map((text) => ({ userId: ctx.userId, date, text })),
          }),
        ]
      : []),
  ]);
  await criarFechamento(ctx, ctx.dia, "usuario", [], ctx.minutos, ctx.instante);
  return { ok: true };
}

/** Done-list de um dia já fechado: editável até o fim do dia seguinte. */
export async function editarDoneList(dia: string, texto: string): Promise<Resultado> {
  const ctx = await carregarContexto();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return { ok: false, motivo: "Dia inválido." };
  if (!podeEditarDoneList(dia, ctx.dia)) {
    return { ok: false, motivo: "Esse dia não aceita mais edição." };
  }
  if (texto.length > 2000) return { ok: false, motivo: "A lista ficou longa demais." };
  const itens = itensDaDoneList(texto);
  if (itens.length > 30) return { ok: false, motivo: "Use até 30 itens na lista." };
  const date = paraColunaDate(dia);
  const f = await db.dayClose.findUnique({
    where: { userId_date: { userId: ctx.userId, date } },
  });
  if (!f) return { ok: false, motivo: "Esse dia ainda não foi fechado." };
  // Os números do dia ficam como estavam; só a lista de conquistas muda.
  await db.dayClose.update({ where: { id: f.id }, data: { doneList: itens } });
  return { ok: true };
}

/** Dia de ontem, se o fechamento automático deixou a done-list vazia. */
export async function verOntem(instante: Date = new Date()) {
  const { ctx } = await executarManutencao(instante);
  const ontem = somarDias(ctx.dia, -1);
  const f = await db.dayClose.findUnique({
    where: { userId_date: { userId: ctx.userId, date: paraColunaDate(ontem) } },
  });
  if (!f) return null;
  return { dia: deColunaDate(f.date), doneList: textoDaDoneList(f.doneList) };
}
