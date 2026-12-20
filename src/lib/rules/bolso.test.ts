import { describe, expect, it } from "vitest";
import { fracaoGastaNoMes, lerResumoBolso, quandoVence, reais } from "./bolso";

const ok = {
  hoje: "2026-12-20",
  podeGastarHoje: 41.5,
  gastoHoje: 12.5,
  disponivelNoMes: 380,
  gastosDoMes: 620.9,
  proximasContas: [
    {
      nome: "Fatura",
      credor: "Banco Alfa",
      valor: 125,
      vencimento: "2026-12-22",
      tipo: "conta",
    },
  ],
};

describe("lerResumoBolso", () => {
  it("aceita o resumo completo e descarta campos a mais", () => {
    const r = lerResumoBolso({ ...ok, saldo: 99999 });
    expect(r?.podeGastarHoje).toBe(41.5);
    expect(r?.proximasContas[0]).toEqual({
      nome: "Fatura",
      credor: "Banco Alfa",
      valor: 125,
      vencimento: "2026-12-22",
    });
    expect(JSON.stringify(r)).not.toContain("saldo");
  });
  it("recusa o que não bate, para não mostrar número errado", () => {
    expect(lerResumoBolso(null)).toBeNull();
    expect(lerResumoBolso({ ...ok, podeGastarHoje: "41" })).toBeNull();
    expect(lerResumoBolso({ ...ok, hoje: "hoje" })).toBeNull();
    expect(lerResumoBolso({ ...ok, proximasContas: [{ nome: 1, valor: 2 }] })).toBeNull();
    expect(lerResumoBolso({ ...ok, gastoHoje: Number.NaN })).toBeNull();
  });
  it("aceita conta sem credor e sem data", () => {
    const r = lerResumoBolso({ ...ok, proximasContas: [{ nome: "Luz", valor: 90 }] });
    expect(r?.proximasContas[0]).toEqual({
      nome: "Luz",
      credor: null,
      valor: 90,
      vencimento: null,
    });
  });
  it("guarda no máximo 5 contas", () => {
    const muitas = Array.from({ length: 9 }, (_, i) => ({ nome: `c${i}`, valor: 1 }));
    expect(
      lerResumoBolso({ ...ok, proximasContas: muitas })?.proximasContas,
    ).toHaveLength(5);
  });
});

describe("quandoVence", () => {
  it("diz em palavras simples", () => {
    expect(quandoVence("2026-12-20", "2026-12-20")).toBe("vence hoje");
    expect(quandoVence("2026-12-21", "2026-12-20")).toBe("vence amanhã");
    expect(quandoVence("2026-12-25", "2026-12-20")).toBe("vence em 5 dias");
    expect(quandoVence("2026-12-19", "2026-12-20")).toBe("venceu ontem");
    expect(quandoVence("2026-12-15", "2026-12-20")).toBe("venceu há 5 dias");
    expect(quandoVence(null, "2026-12-20")).toBe("sem data");
  });
});

describe("reais", () => {
  it("formata em real", () => {
    expect(reais(1234.5).replace(/\s/g, " ")).toBe("R$ 1.234,50");
  });
});

describe("fracaoGastaNoMes", () => {
  it("mostra a parte já gasta", () => {
    expect(fracaoGastaNoMes(250, 750)).toBe(0.25);
    expect(fracaoGastaNoMes(100, 0)).toBe(1);
  });
  it("não inventa barra quando falta base ou o disponível está negativo", () => {
    expect(fracaoGastaNoMes(0, 0)).toBeNull();
    expect(fracaoGastaNoMes(300, -50)).toBe(1);
  });
});
