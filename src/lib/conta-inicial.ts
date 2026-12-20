// Dados iniciais de uma conta nova. Fica fora de src/server para o seed também poder usar.
import type { PrismaClient } from "@/generated/prisma/client";

const hm = (h: number, m = 0) => h * 60 + m;

/** Hábitos, rotina mínima e série de treino de quem acabou de criar a conta. Só preenche o que está vazio. */
export async function criarContaInicial(db: PrismaClient, userId: string) {
  if ((await db.habit.count({ where: { userId } })) === 0) {
    const base = Date.now();
    const ativo = (i: number) => new Date(base + i * 1000);
    await db.habit.create({
      data: {
        userId,
        name: "Arrumar a cama",
        area: "Produtividade",
        measure: "minutos",
        target: 3,
        unit: "min",
        status: "ativo",
        activatedAt: ativo(0),
      },
    });
    await db.habit.create({
      data: {
        userId,
        name: "Beber água",
        area: "Corpo",
        measure: "quantidade",
        target: 6,
        unit: "copos",
        autoSource: "agua",
        status: "ativo",
        activatedAt: ativo(1),
      },
    });
    const treino = await db.habit.create({
      data: {
        userId,
        name: "Treino",
        area: "Corpo",
        frequency: "semanal",
        perWeek: 5,
        measure: "feito",
        autoSource: "treino",
        status: "ativo",
        activatedAt: ativo(2),
      },
    });
    await db.habit.create({
      data: {
        userId,
        name: "Ler 10 páginas",
        area: "Conhecimento",
        measure: "minutos",
        target: 10,
        unit: "min",
        status: "proximo",
      },
    });
    await db.habit.create({
      data: {
        userId,
        name: "Meditar 5 minutos",
        area: "Mente",
        measure: "minutos",
        target: 5,
        unit: "min",
        status: "fila",
        queuePosition: 1,
      },
    });

    if ((await db.routineBlock.count({ where: { userId } })) === 0) {
      await db.routineBlock.createMany({
        data: [
          {
            userId,
            name: "Treino",
            startMin: hm(17),
            endMin: hm(17, 45),
            weekdays: [1, 2, 3, 4, 5],
            reminderOffset: 0,
            kind: "treino" as const,
            habitId: treino.id,
          },
          {
            userId,
            name: "Fechar o dia",
            startMin: hm(22),
            endMin: hm(22, 30),
            weekdays: [0, 1, 2, 3, 4, 5, 6],
            reminderOffset: 0,
            kind: "fechar" as const,
          },
        ],
      });
    }
  }

  if ((await db.workoutExercise.count({ where: { userId } })) === 0) {
    const desde = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
    await db.workoutExercise.createMany({
      data: [
        { name: "Flexões", target: 30, unit: "repeticoes" as const, step: 10 },
        { name: "Abdominais", target: 30, unit: "repeticoes" as const, step: 10 },
        { name: "Agachamentos", target: 30, unit: "repeticoes" as const, step: 10 },
      ].map((e, position) => ({ userId, ...e, position, validFrom: desde })),
    });
  }
}
