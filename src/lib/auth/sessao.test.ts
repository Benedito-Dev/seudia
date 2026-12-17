import { describe, expect, it } from "vitest";
import {
  DURACAO_SESSAO_S,
  criarToken,
  iguaisEmTempoConstante,
  tokenValido,
} from "./sessao";

const SEGREDO = "segredo-de-teste-com-mais-de-32-caracteres";
const AGORA = 1_800_000_000;

describe("sessão", () => {
  it("aceita um token recém-criado", async () => {
    const token = await criarToken(SEGREDO, AGORA);
    expect(await tokenValido(token, SEGREDO, AGORA + 10)).toBe(true);
  });

  it("recusa token expirado", async () => {
    const token = await criarToken(SEGREDO, AGORA);
    expect(await tokenValido(token, SEGREDO, AGORA + DURACAO_SESSAO_S + 1)).toBe(false);
  });

  it("recusa token assinado com outro segredo", async () => {
    const token = await criarToken("outro-segredo-com-mais-de-32-caracteres!!", AGORA);
    expect(await tokenValido(token, SEGREDO, AGORA)).toBe(false);
  });

  it("recusa token com a expiração adulterada", async () => {
    const token = await criarToken(SEGREDO, AGORA);
    const [versao, , assinatura] = token.split(".");
    const forjado = `${versao}.${AGORA + 99_999_999}.${assinatura}`;
    expect(await tokenValido(forjado, SEGREDO, AGORA)).toBe(false);
  });

  it("recusa vazio e lixo", async () => {
    expect(await tokenValido(undefined, SEGREDO, AGORA)).toBe(false);
    expect(await tokenValido("", SEGREDO, AGORA)).toBe(false);
    expect(await tokenValido("abc", SEGREDO, AGORA)).toBe(false);
    expect(await tokenValido("v1.x.y", SEGREDO, AGORA)).toBe(false);
  });
});

describe("iguaisEmTempoConstante", () => {
  it("compara strings", () => {
    expect(iguaisEmTempoConstante("abc", "abc")).toBe(true);
    expect(iguaisEmTempoConstante("abc", "abd")).toBe(false);
    expect(iguaisEmTempoConstante("abc", "abcd")).toBe(false);
    expect(iguaisEmTempoConstante("", "")).toBe(true);
  });
});
