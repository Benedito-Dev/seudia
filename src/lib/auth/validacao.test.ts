import { describe, expect, it } from "vitest";
import {
  emailValido,
  fusoValido,
  codigoDigitado,
  nomeDoEmail,
  normalizarEmail,
  problemaNaSenha,
} from "./validacao";

describe("validação de cadastro", () => {
  it("normaliza o e-mail", () => {
    expect(normalizarEmail("  Ana@Email.COM ")).toBe("ana@email.com");
    expect(normalizarEmail(undefined)).toBe("");
  });
  it("aceita e-mails normais e recusa os quebrados", () => {
    expect(emailValido("ana@email.com")).toBe(true);
    for (const ruim of ["", "ana", "ana@", "@email.com", "ana@email", "a b@c.com"])
      expect(emailValido(ruim)).toBe(false);
  });
  it("nome provisório vem do e-mail", () => {
    expect(nomeDoEmail("ana.silva@x.com")).toBe("Ana Silva");
    expect(nomeDoEmail("joao_99@x.com")).toBe("Joao");
    expect(nomeDoEmail("123@x.com")).toBe("Você");
  });
  it("código: só vale com 6 dígitos", () => {
    expect(codigoDigitado("123 456")).toBe("123456");
    expect(codigoDigitado("12345")).toBeNull();
    expect(codigoDigitado("1234567")).toBeNull();
    expect(codigoDigitado(undefined)).toBeNull();
  });
  it("senha: tamanho, repetição e confirmação", () => {
    expect(problemaNaSenha("curta")).toMatch(/10/);
    expect(problemaNaSenha("uma-senha-boa-1")).toBeNull();
    expect(problemaNaSenha("aaaaaaaaaaaa", "aaaaaaaaaaaa")).toMatch(/repetitiva/);
    expect(problemaNaSenha("uma-senha-boa-1", "outra-coisa-12")).toMatch(/iguais/);
    expect(problemaNaSenha("uma-senha-boa-1", "uma-senha-boa-1")).toBeNull();
    expect(problemaNaSenha("x".repeat(201), "x".repeat(201))).toMatch(/longa/);
  });
  it("fuso inválido vira Sao_Paulo", () => {
    expect(fusoValido("America/Fortaleza")).toBe("America/Fortaleza");
    expect(fusoValido("Lugar/Nenhum")).toBe("America/Sao_Paulo");
    expect(fusoValido(undefined)).toBe("America/Sao_Paulo");
  });
});
