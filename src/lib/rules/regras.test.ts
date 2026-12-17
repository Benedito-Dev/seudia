import { describe, expect, it } from "vitest";
import {
  dataPorExtenso,
  diaDaSemana,
  diaLocal,
  horaCurta,
  minutosDoDia,
  saudacao,
} from "./dia";
import { agora, blocosDoDia, type Bloco } from "./rotina";
import { arcoDoAnel, contagem, contaHoje } from "./habitos";

const FORTALEZA = "America/Fortaleza"; // UTC-3, sem horário de verão
const SAO_PAULO = "America/Sao_Paulo";

describe("dia local", () => {
  it("00:30 UTC de terça ainda é segunda à noite em Fortaleza", () => {
    const t = new Date("2026-12-15T00:30:00Z");
    expect(diaLocal(t, FORTALEZA)).toBe("2026-12-14");
    expect(diaDaSemana(t, FORTALEZA)).toBe(1); // segunda
    expect(minutosDoDia(t, FORTALEZA)).toBe(21 * 60 + 30);
  });

  it("a virada da meia-noite acontece às 03:00 UTC", () => {
    expect(diaLocal(new Date("2026-12-15T02:59:00Z"), FORTALEZA)).toBe("2026-12-14");
    expect(diaLocal(new Date("2026-12-15T03:00:00Z"), FORTALEZA)).toBe("2026-12-15");
  });

  it("domingo é 0", () => {
    expect(diaDaSemana(new Date("2026-12-20T15:00:00Z"), FORTALEZA)).toBe(0);
  });

  it("Fortaleza e São Paulo concordam em dezembro, mas não precisam concordar sempre", () => {
    // Em dezembro São Paulo está em horário de verão? Não desde 2019: ambos UTC-3.
    const t = new Date("2026-12-15T02:30:00Z");
    expect(diaLocal(t, SAO_PAULO)).toBe(diaLocal(t, FORTALEZA));
  });

  it("saudação por faixa de hora", () => {
    expect(saudacao(4 * 60 + 59)).toBe("Boa noite.");
    expect(saudacao(5 * 60)).toBe("Bom dia.");
    expect(saudacao(11 * 60 + 59)).toBe("Bom dia.");
    expect(saudacao(12 * 60)).toBe("Boa tarde.");
    expect(saudacao(18 * 60)).toBe("Boa noite.");
  });

  it("data por extenso", () => {
    expect(dataPorExtenso(new Date("2026-12-14T15:00:00Z"), FORTALEZA)).toBe(
      "Segunda, 14 de dezembro",
    );
  });

  it("hora curta", () => {
    expect(horaCurta(17 * 60 + 30)).toBe("17:30");
    expect(horaCurta(9 * 60)).toBe("09:00");
    expect(horaCurta(1440)).toBe("00:00");
  });
});

const b = (
  id: string,
  startMin: number,
  endMin: number,
  weekdays: number[],
  kind: Bloco["kind"] = "normal",
): Bloco => ({ id, name: id, startMin, endMin, weekdays, habitId: null, kind });

const BLOCOS = [
  b("trabalho", 540, 960, [1, 2, 3, 4, 5]),
  b("treino", 990, 1020, [1, 2, 3, 4, 5, 6], "treino"),
  b("programar", 1050, 1110, [1, 3, 5]),
  b("canal", 1050, 1110, [2, 4]),
  b("fechar", 1320, 1350, [0, 1, 2, 3, 4, 5, 6], "fechar"),
];

describe("agora", () => {
  it("dentro do bloco: atual", () => {
    expect(agora(BLOCOS, 1, 1060)).toMatchObject({
      tipo: "atual",
      bloco: { id: "programar" },
    });
  });

  it("o início é inclusivo e o fim é exclusivo", () => {
    expect(agora(BLOCOS, 1, 1050)).toMatchObject({
      tipo: "atual",
      bloco: { id: "programar" },
    });
    expect(agora(BLOCOS, 1, 1110)).toMatchObject({
      tipo: "proximo",
      bloco: { id: "fechar" },
    });
  });

  it("entre blocos: próximo", () => {
    expect(agora(BLOCOS, 1, 1030)).toMatchObject({
      tipo: "proximo",
      bloco: { id: "programar" },
    });
  });

  it("respeita o dia da semana", () => {
    expect(agora(BLOCOS, 2, 1060)).toMatchObject({
      tipo: "atual",
      bloco: { id: "canal" },
    });
  });

  it("domingo só tem fechar o dia", () => {
    expect(blocosDoDia(BLOCOS, 0).map((x) => x.id)).toEqual(["fechar"]);
    expect(agora(BLOCOS, 0, 600)).toMatchObject({
      tipo: "proximo",
      bloco: { id: "fechar" },
    });
  });

  it("depois do último bloco: nenhum", () => {
    expect(agora(BLOCOS, 1, 1350)).toEqual({ tipo: "nenhum" });
    expect(agora(BLOCOS, 1, 1439)).toEqual({ tipo: "nenhum" });
  });
});

describe("hábitos", () => {
  const treino = new Set(["t"]);

  it("treino não conta no dia de descanso", () => {
    expect(contaHoje("t", 0, 0, treino)).toBe(false);
    expect(contaHoje("t", 1, 0, treino)).toBe(true);
    expect(contaHoje("cama", 0, 0, treino)).toBe(true);
  });

  it("contagem e dia completo", () => {
    expect(
      contagem([
        { id: "a", done: true },
        { id: "b", done: false },
      ]),
    ).toEqual({
      feitos: 1,
      total: 2,
      completo: false,
    });
    expect(contagem([{ id: "a", done: true }]).completo).toBe(true);
  });

  it("sem hábitos nunca é completo", () => {
    expect(contagem([]).completo).toBe(false);
  });

  it("arco do anel", () => {
    expect(arcoDoAnel(0, 3)).toBe("0 164.4");
    expect(arcoDoAnel(3, 3)).toBe("163.4 164.4");
    expect(arcoDoAnel(0, 0)).toBe("0 164.4");
  });
});
