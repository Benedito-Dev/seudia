// Dados do Benedito. Só insere onde a tabela está vazia para o usuário:
// pode rodar de novo sem duplicar nem sobrescrever o que foi mudado no app.
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: ".env.local" });
config();

function exigir(valor: string | undefined, nome: string): string {
  if (!valor) throw new Error(nome + " não definido.");
  return valor;
}

const userId = exigir(process.env.APP_USER_ID, "APP_USER_ID");
const url = exigir(process.env.DIRECT_URL ?? process.env.DATABASE_URL, "DATABASE_URL");

const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: url,
    max: process.env.DATABASE_POOL_MAX
      ? Number(process.env.DATABASE_POOL_MAX)
      : undefined,
  }),
});

const hm = (h: number, m = 0) => h * 60 + m;
const SEG_A_SEX = [1, 2, 3, 4, 5];
const TODOS = [0, 1, 2, 3, 4, 5, 6];

async function main() {
  // Usuário (o id é o APP_USER_ID). Tem que ser o primeiro comando.
  await db.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      name: "Benedito",
      timezone: "America/Fortaleza",
      closeMin: hm(22),
      restWeekday: 0,
      waterGoalCups: 6,
      cupMl: 250,
    },
    update: {},
  });

  // Conta do dono: e-mail e senha (hash) vêm do ambiente, só enquanto a conta ainda não tem.
  const emailDono = process.env.APP_EMAIL?.trim().toLowerCase();
  // No .env.local cada "$" do hash vem escrito "\$" (o Next entende; o dotenv não).
  const hashDono = process.env.APP_PASSWORD_HASH?.trim().replaceAll("\\$", "$");
  if (emailDono && hashDono?.startsWith("$argon2")) {
    await db.user.updateMany({
      // Também conserta uma gravação antiga cujo hash ficou com barras (não começa com $argon2).
      where: {
        id: userId,
        OR: [
          { email: null },
          { passwordHash: null },
          { NOT: { passwordHash: { startsWith: "$argon2" } } },
        ],
      },
      data: { email: emailDono, passwordHash: hashDono },
    });
  }

  // Hábitos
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
        perWeek: 6,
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

    // Rotina (lembrete na hora do início de cada bloco)
    if ((await db.routineBlock.count({ where: { userId } })) === 0) {
      const bloco = (
        name: string,
        start: number,
        end: number,
        weekdays: number[],
        extra: { kind?: "normal" | "treino" | "fechar"; habitId?: string } = {},
      ) => ({
        userId,
        name,
        startMin: start,
        endMin: end,
        weekdays,
        reminderOffset: 0,
        ...extra,
      });

      await db.routineBlock.createMany({
        data: [
          bloco("Trabalho", hm(9), hm(16), SEG_A_SEX),
          bloco("Descompressão", hm(16), hm(16, 30), SEG_A_SEX),
          bloco("Treino", hm(16, 30), hm(17), [1, 2, 3, 4, 5, 6], {
            kind: "treino",
            habitId: treino.id,
          }),
          bloco("Programar", hm(17, 30), hm(18, 30), [1, 3, 5]),
          bloco("Canal", hm(17, 30), hm(18, 30), [2, 4]),
          bloco("Faculdade", hm(19), hm(20), [1, 3, 5]),
          bloco("Programar", hm(19), hm(20), [2, 4]),
          // Sem fim definido no pedido: 30 min, porque o fim precisa ser depois do início.
          bloco("Fechar o dia", hm(22), hm(22, 30), TODOS, { kind: "fechar" }),
        ],
      });
    }
  }

  // Série de treino (usada na Fase 4)
  // Bancos semeados antes da Fase 4 não tinham o campo auto_source.
  await db.habit.updateMany({
    where: { userId, name: "Treino", autoSource: null },
    data: { autoSource: "treino" },
  });
  await db.habit.updateMany({
    where: { userId, name: { startsWith: "Beber" }, autoSource: null },
    data: { autoSource: "agua" },
  });

  if ((await db.workoutExercise.count({ where: { userId } })) === 0) {
    const desde = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
    await db.workoutExercise.createMany({
      data: [
        { name: "Flexões (5x10)", target: 50, unit: "repeticoes" as const, step: 10 },
        { name: "Abdominais", target: 50, unit: "repeticoes" as const, step: 10 },
        { name: "Agachamentos", target: 40, unit: "repeticoes" as const, step: 10 },
        { name: "Corda", target: 3, unit: "minutos" as const, step: 1 },
      ].map((e, position) => ({ userId, ...e, position, validFrom: desde })),
    });
  }

  const [h, b, e] = await Promise.all([
    db.habit.count({ where: { userId } }),
    db.routineBlock.count({ where: { userId } }),
    db.workoutExercise.count({ where: { userId } }),
  ]);
  console.log(`Seed ok: ${h} hábitos, ${b} blocos, ${e} exercícios.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
