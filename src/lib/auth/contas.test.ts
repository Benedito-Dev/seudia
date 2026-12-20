import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarBancoDeTeste, type BancoDeTeste } from "@/test/banco";

const { criarCodigo, conferirCodigo, passouDoLimite, MAX_TENTATIVAS, CODIGO_VALE_S } =
  await import("./codigos-de-email");
const { criarContaInicial } = await import("@/lib/conta-inicial");
const { hashDaSenha, senhaConfere } = await import("./senha");

let banco: BancoDeTeste;
beforeAll(async () => {
  banco = await criarBancoDeTeste();
});
afterAll(async () => banco?.fechar());

const T0 = new Date("2026-12-22T12:00:00Z");
const depois = (s: number) => new Date(T0.getTime() + s * 1000);

describe("códigos de e-mail", () => {
  it("tem 6 dígitos, guarda só o hash e funciona uma vez", async () => {
    const c = await criarCodigo("a@a.com", "cadastro", "1.1.1.1", "hash-da-senha", T0);
    expect(c).toMatch(/^\d{6}$/);
    const linha = await banco.prisma.emailCode.findFirstOrThrow({
      where: { email: "a@a.com" },
    });
    expect(linha.codeHash).not.toContain(c);
    expect(linha.passwordHash).toBe("hash-da-senha");
    expect(await conferirCodigo("a@a.com", "cadastro", c, depois(10))).toEqual({
      ok: true,
      passwordHash: "hash-da-senha",
    });
    expect(await conferirCodigo("a@a.com", "cadastro", c, depois(20))).toMatchObject({
      ok: false,
    });
  });

  it("código errado conta tentativa; certo depois ainda vale", async () => {
    const c = await criarCodigo("b@b.com", "cadastro", "1.1.1.1", "h", T0);
    const errado = c === "000000" ? "111111" : "000000";
    expect(await conferirCodigo("b@b.com", "cadastro", errado, depois(5))).toEqual({
      ok: false,
      motivo: "errado",
    });
    expect((await conferirCodigo("b@b.com", "cadastro", c, depois(6))).ok).toBe(true);
  });

  it("depois de 5 erros nem o código certo vale", async () => {
    const c = await criarCodigo("c@c.com", "cadastro", "1.1.1.1", "h", T0);
    const errado = c === "000000" ? "111111" : "000000";
    for (let i = 0; i < MAX_TENTATIVAS; i++)
      await conferirCodigo("c@c.com", "cadastro", errado, depois(5));
    expect(await conferirCodigo("c@c.com", "cadastro", c, depois(6))).toEqual({
      ok: false,
      motivo: "tentativas",
    });
  });

  it("vence em 10 minutos", async () => {
    const c = await criarCodigo("d@d.com", "senha", "1.1.1.1", null, T0);
    expect(
      await conferirCodigo("d@d.com", "senha", c, depois(CODIGO_VALE_S + 1)),
    ).toEqual({
      ok: false,
      motivo: "vencido",
    });
  });

  it("um código novo cancela o anterior", async () => {
    const velho = await criarCodigo("e@e.com", "cadastro", "1.1.1.1", "h", T0);
    const novo = await criarCodigo("e@e.com", "cadastro", "1.1.1.1", "h", depois(30));
    if (velho !== novo) {
      expect((await conferirCodigo("e@e.com", "cadastro", velho, depois(40))).ok).toBe(
        false,
      );
    }
    expect((await conferirCodigo("e@e.com", "cadastro", novo, depois(41))).ok).toBe(true);
  });

  it("código de cadastro não serve para trocar senha, nem de outro e-mail", async () => {
    const c = await criarCodigo("f@f.com", "cadastro", "1.1.1.1", "h", T0);
    expect((await conferirCodigo("f@f.com", "senha", c, depois(5))).ok).toBe(false);
    expect((await conferirCodigo("outro@f.com", "cadastro", c, depois(5))).ok).toBe(
      false,
    );
  });

  it("limita pedidos: 3 por e-mail e 10 por IP na hora", async () => {
    for (let i = 0; i < 3; i++)
      await criarCodigo("g@g.com", "senha", "3.3.3.3", null, T0);
    expect(await passouDoLimite("9.9.9.9", "g@g.com", depois(60))).toBe(true);
    expect(await passouDoLimite("9.9.9.9", "outro@g.com", depois(60))).toBe(false);
    expect(await passouDoLimite("9.9.9.9", "g@g.com", depois(3700))).toBe(false);
    for (let i = 0; i < 10; i++)
      await criarCodigo(`x${i}@g.com`, "senha", "4.4.4.4", null, T0);
    expect(await passouDoLimite("4.4.4.4", "novo@g.com", depois(60))).toBe(true);
  });
});

describe("conta nova", () => {
  it("e-mail é único e a conta nasce com hábitos, rotina e série", async () => {
    const hash = await hashDaSenha("uma-senha-boa-1");
    const u = await banco.prisma.user.create({
      data: { name: "Ana", email: "ana@a.com", passwordHash: hash },
    });
    await criarContaInicial(banco.prisma, u.id);
    const habitos = await banco.prisma.habit.findMany({ where: { userId: u.id } });
    expect(
      habitos
        .map((h) => h.autoSource)
        .filter(Boolean)
        .sort(),
    ).toEqual(["agua", "treino"]);
    expect(
      await banco.prisma.routineBlock.count({ where: { userId: u.id, kind: "fechar" } }),
    ).toBe(1);
    expect(await banco.prisma.workoutExercise.count({ where: { userId: u.id } })).toBe(3);
    await criarContaInicial(banco.prisma, u.id);
    expect(await banco.prisma.habit.count({ where: { userId: u.id } })).toBe(5);
    expect(await senhaConfere(hash, "uma-senha-boa-1")).toBe(true);
    expect(await senhaConfere(hash, "errada-errada-1")).toBe(false);
  });

  it("dados de uma conta não aparecem na outra", async () => {
    const b = await banco.prisma.user.create({
      data: { name: "Beto", email: "beto@b.com" },
    });
    await criarContaInicial(banco.prisma, b.id);
    const ana = await banco.prisma.user.findUniqueOrThrow({
      where: { email: "ana@a.com" },
    });
    const deAna = await banco.prisma.habit.findMany({ where: { userId: ana.id } });
    const deBeto = await banco.prisma.habit.findMany({ where: { userId: b.id } });
    expect(deAna.some((h) => deBeto.some((x) => x.id === h.id))).toBe(false);
    expect(deBeto).toHaveLength(5);
  });
});
