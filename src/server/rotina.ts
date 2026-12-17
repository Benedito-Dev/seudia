import "server-only";
import { db } from "@/lib/db";
import { semanaDe } from "@/lib/rules/dia";
import { mensagemDoProblema, validarBloco } from "@/lib/rules/blocos";
import { carregarContexto, type Resultado } from "./base";
import { executarManutencao, paraBloco } from "./manutencao";

export type BlocoDaRotina = {
  id: string;
  nome: string;
  inicio: number;
  fim: number;
  dias: number[];
  lembrete: number | null;
  habitoId: string | null;
  tipo: "normal" | "treino" | "fechar";
};

const paraDTO = (
  b: Awaited<ReturnType<typeof db.routineBlock.findMany>>[number],
): BlocoDaRotina => ({
  id: b.id,
  nome: b.name,
  inicio: b.startMin,
  fim: b.endMin,
  dias: b.weekdays,
  lembrete: b.reminderOffset,
  habitoId: b.habitId,
  tipo: b.kind,
});

export async function verRotina(instante: Date = new Date()) {
  const { ctx } = await executarManutencao(instante);
  const [blocos, habitos] = await Promise.all([
    db.routineBlock.findMany({
      where: { userId: ctx.userId },
      orderBy: { startMin: "asc" },
    }),
    db.habit.findMany({
      where: { userId: ctx.userId, status: { in: ["ativo", "proximo", "fila"] } },
      orderBy: [{ status: "asc" }, { name: "asc" }],
      select: { id: true, name: true, status: true },
    }),
  ]);
  return {
    hoje: ctx.dia,
    diaSemana: ctx.diaSemana,
    minutos: ctx.minutos,
    semana: semanaDe(ctx.dia),
    blocos: blocos.map(paraDTO),
    habitos: habitos.map((h) => ({ id: h.id, nome: h.name })),
  };
}

export async function verBloco(id: string) {
  const ctx = await carregarContexto();
  const bloco = await db.routineBlock.findFirst({ where: { id, userId: ctx.userId } });
  return bloco ? paraDTO(bloco) : null;
}

export type EntradaDeBloco = {
  nome: string;
  inicio: number;
  fim: number;
  dias: number[];
  lembrete: number | null;
  habitoId: string | null;
};

async function validar(
  userId: string,
  e: EntradaDeBloco,
  id: string | undefined,
  tipo: BlocoDaRotina["tipo"],
): Promise<string | null> {
  if (e.lembrete !== null && ![0, 5, 15].includes(e.lembrete))
    return "Lembrete inválido.";
  if (e.habitoId) {
    const h = await db.habit.findFirst({ where: { id: e.habitoId, userId } });
    if (!h) return "Hábito não encontrado.";
  }
  const existentes = (await db.routineBlock.findMany({ where: { userId } })).map(
    paraBloco,
  );
  const problema = validarBloco(
    { id, name: e.nome, startMin: e.inicio, endMin: e.fim, weekdays: e.dias, kind: tipo },
    existentes,
  );
  return problema ? mensagemDoProblema(problema) : null;
}

export async function criarBloco(e: EntradaDeBloco): Promise<Resultado<{ id: string }>> {
  const ctx = await carregarContexto();
  const erro = await validar(ctx.userId, e, undefined, "normal");
  if (erro) return { ok: false, motivo: erro };
  const b = await db.routineBlock.create({
    data: {
      userId: ctx.userId,
      name: e.nome.trim(),
      startMin: e.inicio,
      endMin: e.fim,
      weekdays: [...new Set(e.dias)].sort(),
      reminderOffset: e.lembrete,
      habitId: e.habitoId,
    },
  });
  return { ok: true, id: b.id };
}

export async function editarBloco(id: string, e: EntradaDeBloco): Promise<Resultado> {
  const ctx = await carregarContexto();
  const atual = await db.routineBlock.findFirst({ where: { id, userId: ctx.userId } });
  if (!atual) return { ok: false, motivo: "Bloco não encontrado." };
  const erro = await validar(ctx.userId, e, id, atual.kind);
  if (erro) return { ok: false, motivo: erro };
  await db.routineBlock.update({
    where: { id },
    data: {
      name: e.nome.trim(),
      startMin: e.inicio,
      endMin: e.fim,
      weekdays: [...new Set(e.dias)].sort(),
      reminderOffset: e.lembrete,
      habitId: e.habitoId,
    },
  });
  return { ok: true };
}

export async function excluirBloco(id: string): Promise<Resultado> {
  const ctx = await carregarContexto();
  const atual = await db.routineBlock.findFirst({ where: { id, userId: ctx.userId } });
  if (!atual) return { ok: false, motivo: "Bloco não encontrado." };
  if (atual.kind === "fechar") {
    return { ok: false, motivo: "O horário de fechar o dia muda em Ajustes." };
  }
  await db.routineBlock.delete({ where: { id } });
  return { ok: true };
}

/** O sino da Rotina: liga (na hora) ou desliga o lembrete do bloco. */
export async function alternarLembrete(id: string): Promise<Resultado> {
  const ctx = await carregarContexto();
  const b = await db.routineBlock.findFirst({ where: { id, userId: ctx.userId } });
  if (!b) return { ok: false, motivo: "Bloco não encontrado." };
  await db.routineBlock.update({
    where: { id },
    data: { reminderOffset: b.reminderOffset === null ? 0 : null },
  });
  return { ok: true };
}
