import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { criarBancoDeTeste, USUARIO_TESTE, type BancoDeTeste } from "@/test/banco";

// Sem navegador não há cookie: o id do usuário do teste vem fixo.
vi.mock("./usuario", () => ({
  usuarioId: async () => "11111111-2222-4333-8444-555555555555",
}));

const { definirCopos, verCorpo, lerCopos, ajustarMetaDeAgua, salvarNota } =
  await import("./corpo");
const { fecharODia, editarDoneList, verFechar } = await import("./fechar");
const { fecharDiasPendentes } = await import("./manutencao");
const { carregarContexto, paraColunaDate } = await import("./base");
const { somarDias } = await import("@/lib/rules/dia");

let banco: BancoDeTeste;
let hoje: string;

beforeAll(async () => {
  banco = await criarBancoDeTeste();
  await banco.prisma.user.create({
    data: {
      id: USUARIO_TESTE,
      name: "T",
      timezone: "America/Fortaleza",
      createdAt: new Date(),
    },
  });
  hoje = (await carregarContexto()).dia;
});
afterAll(async () => banco?.fechar());

describe("água no check-in", () => {
  it("A4 sem hábito: ler mostra 0 e não cria nada; gravar cria na biblioteca", async () => {
    expect((await verCorpo()).agua.copos).toBe(0);
    expect(await banco.prisma.habit.count()).toBe(0);
    expect(await definirCopos(3)).toEqual({ ok: true });
    const h = await banco.prisma.habit.findMany();
    expect(h).toHaveLength(1);
    expect(h[0]).toMatchObject({
      status: "biblioteca",
      autoSource: "agua",
      name: "Beber água",
    });
    expect(await lerCopos(USUARIO_TESTE, hoje)).toBe(3);
    expect((await verCorpo()).agua.copos).toBe(3);
  });

  it("A1 meta batida marca done; A2 hábito pausado continua pausado e guarda copos", async () => {
    await banco.prisma.habit.updateMany({
      where: { autoSource: "agua" },
      data: { status: "pausado" },
    });
    await definirCopos(6);
    const c = await banco.prisma.habitCheckin.findFirstOrThrow({
      where: { habit: { autoSource: "agua" } },
    });
    expect(c).toMatchObject({ value: 6, done: true });
    expect(
      (await banco.prisma.habit.findFirstOrThrow({ where: { autoSource: "agua" } }))
        .status,
    ).toBe("pausado");
    await definirCopos(2);
    expect((await banco.prisma.habitCheckin.findFirstOrThrow()).done).toBe(false);
  });

  it("A5 gravar duas vezes mantém um só hábito e um só check-in", async () => {
    await banco.prisma.habitCheckin.deleteMany();
    await banco.prisma.habit.deleteMany();
    await definirCopos(1);
    await definirCopos(2);
    expect(await banco.prisma.habit.count()).toBe(1);
    expect(await banco.prisma.habitCheckin.count()).toBe(1);
    // O índice único em si é provado em src/test/migracao.test.ts (M6): um erro do banco
    // derruba a conexão única do PGlite por socket, então aqui não o provocamos.
  });

  it("A7 mudar a meta recalcula done, mantém copos e o hábito acompanha a meta", async () => {
    await definirCopos(4);
    await ajustarMetaDeAgua(4, 250);
    let c = await banco.prisma.habitCheckin.findFirstOrThrow();
    expect(c).toMatchObject({ value: 4, done: true });
    const h = await banco.prisma.habit.findFirstOrThrow();
    expect(h).toMatchObject({ target: 4, name: "Beber água" });
    await ajustarMetaDeAgua(8, 250);
    c = await banco.prisma.habitCheckin.findFirstOrThrow();
    expect(c).toMatchObject({ value: 4, done: false });
  });

  it("A9 faixa recusada", async () => {
    expect((await definirCopos(-1)).ok).toBe(false);
    expect((await definirCopos(99)).ok).toBe(false);
  });
});

describe("fechamento e done-list", () => {
  it("F1 fechar com notas soltas: done_list é o texto e as notas somem", async () => {
    await salvarNota("nota solta");
    expect(await banco.prisma.note.count()).toBe(1);
    expect(await fecharODia("a\nb")).toEqual({ ok: true });
    const f = await banco.prisma.dayClose.findFirstOrThrow({
      where: { date: paraColunaDate(hoje) },
    });
    expect(f.doneList).toEqual(["a", "b"]);
    expect(await banco.prisma.note.count()).toBe(0);
  });

  it("F6 editar a done-list não deixa cópia em notas e a tela mostra o editado", async () => {
    expect(await editarDoneList(hoje, "x")).toEqual({ ok: true });
    const f = await banco.prisma.dayClose.findFirstOrThrow({
      where: { date: paraColunaDate(hoje) },
    });
    expect(f.doneList).toEqual(["x"]);
    expect(await banco.prisma.note.count()).toBe(0);
    const tela = await verFechar();
    expect(JSON.stringify(tela)).toContain("x");
  });

  it("F8 nota depois de fechar é recusada; F7 fechar de novo não duplica", async () => {
    expect((await salvarNota("tarde")).ok).toBe(false);
    expect(await fecharODia("y")).toEqual({ ok: true });
    expect(
      await banco.prisma.dayClose.count({ where: { date: paraColunaDate(hoje) } }),
    ).toBe(1);
  });

  it("F4/F5 fechamento automático de dias pendentes leva só as notas de cada dia", async () => {
    await banco.prisma.dayClose.deleteMany();
    await banco.prisma.note.deleteMany();
    const d1 = somarDias(hoje, -2);
    const d2 = somarDias(hoje, -1);
    await banco.prisma.user.update({
      where: { id: USUARIO_TESTE },
      data: { createdAt: new Date(`${d1}T12:00:00Z`) },
    });
    await banco.prisma.note.createMany({
      data: [
        { userId: USUARIO_TESTE, date: paraColunaDate(d1), text: "um" },
        { userId: USUARIO_TESTE, date: paraColunaDate(d1), text: "dois" },
        { userId: USUARIO_TESTE, date: paraColunaDate(d2), text: "tres" },
      ],
    });
    const ctx = await carregarContexto();
    const n = await fecharDiasPendentes(ctx);
    expect(n).toBeGreaterThanOrEqual(2);
    const f1 = await banco.prisma.dayClose.findFirstOrThrow({
      where: { date: paraColunaDate(d1) },
    });
    const f2 = await banco.prisma.dayClose.findFirstOrThrow({
      where: { date: paraColunaDate(d2) },
    });
    expect(f1.doneList).toEqual(["um", "dois"]);
    expect(f2.doneList).toEqual(["tres"]);
    expect(f1.closedBy).toBe("automatico");
    expect(await banco.prisma.note.count()).toBe(0);
  });
});
