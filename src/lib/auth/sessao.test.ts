import { describe, expect, it } from "vitest";
import { iguaisEmTempoConstante } from "./sessao";
import {
  DEGRAUS_POR_EMAIL,
  DEGRAUS_POR_IP,
  JANELA_S,
  segundosDeBloqueio,
} from "./bloqueio";

describe("comparação em tempo constante", () => {
  it("iguais", () => expect(iguaisEmTempoConstante("abc", "abc")).toBe(true));
  it("diferentes", () => expect(iguaisEmTempoConstante("abc", "abd")).toBe(false));
  it("tamanhos diferentes", () =>
    expect(iguaisEmTempoConstante("abc", "abcd")).toBe(false));
});

const AGORA = new Date("2026-12-21T12:00:00Z");
const erros = (n: number, haSegundos = 0) =>
  Array.from({ length: n }, () => new Date(AGORA.getTime() - haSegundos * 1000));

describe("bloqueio progressivo", () => {
  it("4 erros: liberado", () => {
    expect(segundosDeBloqueio(erros(4), AGORA, DEGRAUS_POR_IP)).toBe(0);
  });
  it("5 erros agora: 1 minuto", () => {
    expect(segundosDeBloqueio(erros(5), AGORA, DEGRAUS_POR_IP)).toBe(60);
  });
  it("5 erros há 30 s: faltam 30 s", () => {
    expect(segundosDeBloqueio(erros(5, 30), AGORA, DEGRAUS_POR_IP)).toBe(30);
  });
  it("5 erros há 2 min: liberado", () => {
    expect(segundosDeBloqueio(erros(5, 120), AGORA, DEGRAUS_POR_IP)).toBe(0);
  });
  it("10 erros agora: 15 minutos", () => {
    expect(segundosDeBloqueio(erros(10), AGORA, DEGRAUS_POR_IP)).toBe(15 * 60);
  });
  it("20 erros agora: 1 hora", () => {
    expect(segundosDeBloqueio(erros(20), AGORA, DEGRAUS_POR_IP)).toBe(3600);
  });
  it("erros fora da janela de 1 h não contam", () => {
    expect(segundosDeBloqueio(erros(30, JANELA_S + 5), AGORA, DEGRAUS_POR_IP)).toBe(0);
  });
  it("por e-mail os limites são 3 vezes maiores", () => {
    expect(segundosDeBloqueio(erros(14), AGORA, DEGRAUS_POR_EMAIL)).toBe(0);
    expect(segundosDeBloqueio(erros(15), AGORA, DEGRAUS_POR_EMAIL)).toBe(60);
  });
});
