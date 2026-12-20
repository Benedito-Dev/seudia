import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarBancoDeTeste, USUARIO_TESTE, type BancoDeTeste } from "@/test/banco";

const { criarSessao, validarSessao, revogarSessao, revogarTodas } =
  await import("./sessoes");
const { registrarErro, segundosBloqueado, zerarErros } = await import("./tentativas");
const { DURACAO_SESSAO_S } = await import("./sessao");

let banco: BancoDeTeste;
beforeAll(async () => {
  banco = await criarBancoDeTeste();
});
afterAll(async () => banco?.fechar());

const T0 = new Date("2026-12-21T12:00:00Z");
const depois = (s: number) => new Date(T0.getTime() + s * 1000);

describe("sessões no banco", () => {
  it("cria, valida e guarda só o hash", async () => {
    const token = await criarSessao(USUARIO_TESTE, "Safari", T0);
    const linha = await banco.prisma.session.findFirstOrThrow();
    expect(linha.tokenHash).not.toContain(token);
    expect(linha.tokenHash).toHaveLength(64);
    expect(await validarSessao(token, depois(10))).toMatchObject({
      userId: USUARIO_TESTE,
    });
  });

  it("token inventado ou vazio é recusado", async () => {
    expect(await validarSessao("x".repeat(43), T0)).toBeNull();
    expect(await validarSessao(undefined, T0)).toBeNull();
    expect(await validarSessao("curto", T0)).toBeNull();
  });

  it("vence depois de 7 dias sem uso", async () => {
    const token = await criarSessao(USUARIO_TESTE, null, T0);
    expect(await validarSessao(token, depois(DURACAO_SESSAO_S + 1))).toBeNull();
  });

  it("renova a validade ao usar depois de 1 hora", async () => {
    const token = await criarSessao(USUARIO_TESTE, null, T0);
    const tarde = depois(2 * 3600);
    expect(await validarSessao(token, tarde)).not.toBeNull();
    // Passaria do prazo original, mas foi renovada.
    expect(await validarSessao(token, depois(DURACAO_SESSAO_S + 3600))).not.toBeNull();
  });

  it("revogar uma derruba só ela; revogar todas derruba as outras", async () => {
    const a = await criarSessao(USUARIO_TESTE, "A", T0);
    const b = await criarSessao(USUARIO_TESTE, "B", T0);
    await revogarSessao(a);
    expect(await validarSessao(a, T0)).toBeNull();
    expect(await validarSessao(b, T0)).not.toBeNull();
    const atual = (await validarSessao(b, T0))!;
    await revogarTodas(USUARIO_TESTE, atual.id);
    expect(await banco.prisma.session.count()).toBe(1);
    expect(await validarSessao(b, T0)).not.toBeNull();
  });
});

describe("tentativas de login no banco", () => {
  it("5 erros do mesmo IP bloqueiam; outro IP segue livre; sucesso zera", async () => {
    for (let i = 0; i < 5; i++) await registrarErro("1.1.1.1", "a@a.com", T0);
    expect(await segundosBloqueado("1.1.1.1", "outro@x.com", T0)).toBe(60);
    expect(await segundosBloqueado("2.2.2.2", "outro@x.com", T0)).toBe(0);
    await zerarErros("1.1.1.1", "a@a.com");
    expect(await segundosBloqueado("1.1.1.1", "a@a.com", T0)).toBe(0);
  });

  it("limpa erros com mais de 24 h", async () => {
    await registrarErro("3.3.3.3", "z@z.com", new Date(T0.getTime() - 25 * 3600 * 1000));
    await registrarErro("3.3.3.3", "z@z.com", T0);
    expect(await banco.prisma.loginAttempt.count({ where: { ip: "3.3.3.3" } })).toBe(1);
  });
});
