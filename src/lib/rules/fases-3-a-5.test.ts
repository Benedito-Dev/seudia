import { describe, expect, it } from "vitest";
import { avisosNoMinuto, minutosDeAgua, type ContextoAvisos } from "./avisos";
import { mensagemDoProblema, validarBloco, type BlocoNovo } from "./blocos";
import { diaCurto, horaDeFechar, instanteLocal, semanaDe, somarDias } from "./dia";
import {
  blocosCumpridos,
  itensDaDoneList,
  linkDoWhatsapp,
  montarRelatorio,
  podeEditarDoneList,
} from "./fechamento";
import type { Bloco } from "./rotina";
import {
  deveDestravar,
  diasParaDestravar,
  sequenciaDoHabito,
  sequenciaFirme,
} from "./trilha";
import { litros } from "./agua";

const b = (
  id: string,
  startMin: number,
  endMin: number,
  weekdays: number[],
  kind: Bloco["kind"] = "normal",
  habitId: string | null = null,
): Bloco => ({ id, name: id, startMin, endMin, weekdays, habitId, kind });

const hm = (h: number, m = 0) => h * 60 + m;

// A rotina do Benedito.
const ROTINA: Bloco[] = [
  b("Trabalho", hm(9), hm(16), [1, 2, 3, 4, 5]),
  b("Descompressão", hm(16), hm(16, 30), [1, 2, 3, 4, 5]),
  b("Treino", hm(16, 30), hm(17), [1, 2, 3, 4, 5, 6], "treino", "h-treino"),
  b("Programar", hm(17, 30), hm(18, 30), [1, 3, 5]),
  b("Canal", hm(17, 30), hm(18, 30), [2, 4]),
  b("Faculdade", hm(19), hm(20), [1, 3, 5]),
  b("Fechar o dia", hm(22), hm(22, 30), [0, 1, 2, 3, 4, 5, 6], "fechar"),
];

const novo = (p: Partial<BlocoNovo>): BlocoNovo => ({
  name: "Leitura",
  startMin: hm(21),
  endMin: hm(21, 30),
  weekdays: [1, 2, 3, 4, 5],
  kind: "normal",
  ...p,
});

describe("datas", () => {
  it("soma dias atravessando mês e ano", () => {
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(somarDias("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("semana de segunda a domingo", () => {
    const s = semanaDe("2026-12-16"); // quarta
    expect(s[0]).toBe("2026-12-14");
    expect(s[6]).toBe("2026-12-20");
    expect(semanaDe("2026-12-20")[0]).toBe("2026-12-14"); // domingo ainda é a mesma semana
  });
  it("instante local de Fortaleza é +3h em UTC", () => {
    expect(instanteLocal("2026-12-14", hm(22), "America/Fortaleza").toISOString()).toBe(
      "2026-12-15T01:00:00.000Z",
    );
  });
  it("abreviação do relatório", () => {
    expect(diaCurto("2026-12-14")).toBe("seg 14/12");
  });
  it("fechar às 00:00 vale 23:59", () => {
    expect(horaDeFechar(0)).toBe(1439);
    expect(horaDeFechar(1320)).toBe(1320);
  });
});

describe("validar bloco", () => {
  it("aceita a sua rotina inteira, bloco por bloco", () => {
    for (const bl of ROTINA) {
      expect(
        validarBloco(
          {
            id: bl.id,
            name: bl.name,
            startMin: bl.startMin,
            endMin: bl.endMin,
            weekdays: bl.weekdays,
            kind: bl.kind,
          },
          ROTINA,
        ),
      ).toBeNull();
    }
  });
  it("bloco livre às 21h passa", () => {
    expect(validarBloco(novo({}), ROTINA)).toBeNull();
  });
  it("sobreposição é conflito e sugere o fim do outro", () => {
    const p = validarBloco(novo({ startMin: hm(19, 30), endMin: hm(20, 30) }), ROTINA);
    expect(p).toMatchObject({ tipo: "conflito", sugestaoInicio: hm(20) });
    expect(mensagemDoProblema(p!)).toBe("Conflita com Faculdade (19:00–20:00).");
  });
  it("encostar sem sobrepor é permitido (fim = início)", () => {
    expect(validarBloco(novo({ startMin: hm(20), endMin: hm(21) }), ROTINA)).toBeNull();
  });
  it("só conflita nos dias em comum", () => {
    // Canal é ter/qui; um bloco de seg/qua/sex no mesmo horário já conflita com Programar,
    // mas num sábado não conflita com nada.
    expect(
      validarBloco(
        novo({ startMin: hm(17, 30), endMin: hm(18, 30), weekdays: [6] }),
        ROTINA,
      ),
    ).toBeNull();
    expect(
      validarBloco(
        novo({ startMin: hm(17, 30), endMin: hm(18, 30), weekdays: [2] }),
        ROTINA,
      ),
    ).toMatchObject({
      tipo: "conflito",
    });
  });
  it("30 min depois do treino: 17:15 é colado demais, 17:30 passa", () => {
    const colado = validarBloco(
      novo({ startMin: hm(17, 15), endMin: hm(17, 25) }),
      ROTINA,
    );
    expect(colado).toMatchObject({ tipo: "treino", sugestaoInicio: hm(17, 30) });
    expect(
      validarBloco(
        novo({ startMin: hm(17, 30), endMin: hm(17, 40), weekdays: [6] }),
        ROTINA,
      ),
    ).toBeNull();
  });
  it("conflito com o treino sugere 30 min depois do fim dele", () => {
    const p = validarBloco(novo({ startMin: hm(16, 45), endMin: hm(17, 15) }), ROTINA);
    expect(p).toMatchObject({ tipo: "conflito", sugestaoInicio: hm(17, 30) });
  });
  it("treino novo colado antes de outro bloco", () => {
    const p = validarBloco(
      novo({ kind: "treino", startMin: hm(17, 0), endMin: hm(17, 20), weekdays: [6] }),
      [b("Aula", hm(17, 30), hm(18), [6])],
    );
    expect(p).toMatchObject({ tipo: "treino", sugestaoInicio: null });
  });
  it("sem sugestão quando passaria da meia-noite", () => {
    const p = validarBloco(novo({ startMin: hm(22, 10), endMin: hm(23, 55) }), ROTINA);
    expect(p).toMatchObject({ tipo: "conflito", sugestaoInicio: null });
  });
  it("campos inválidos", () => {
    expect(validarBloco(novo({ name: "  " }), ROTINA)).toMatchObject({ tipo: "nome" });
    expect(validarBloco(novo({ weekdays: [] }), ROTINA)).toMatchObject({ tipo: "dias" });
    expect(validarBloco(novo({ startMin: 600, endMin: 600 }), ROTINA)).toMatchObject({
      tipo: "horario",
    });
    expect(validarBloco(novo({ endMin: 1500 }), ROTINA)).toMatchObject({
      tipo: "horario",
    });
    expect(validarBloco(novo({ weekdays: [7] }), ROTINA)).toMatchObject({ tipo: "dias" });
  });
  it("editar um bloco não conflita com ele mesmo", () => {
    const fac = ROTINA.find((x) => x.id === "Faculdade")!;
    expect(
      validarBloco(
        {
          id: fac.id,
          name: "Faculdade",
          startMin: fac.startMin,
          endMin: fac.endMin + 15,
          weekdays: fac.weekdays,
          kind: "normal",
        },
        ROTINA,
      ),
    ).toBeNull();
  });
});

const ctx = (p: Partial<ContextoAvisos>): ContextoAvisos => ({
  minuto: 0,
  diaSemana: 1,
  blocos: ROTINA,
  notifyBlocks: true,
  notifyWater: true,
  closeMin: hm(22),
  restWeekday: 0,
  copos: 0,
  metaCopos: 6,
  exerciciosDeHoje: 4,
  diaFechado: false,
  destraves: [],
  lembretes: Object.fromEntries(ROTINA.map((x) => [x.id, 0])),
  ...p,
});

describe("avisos", () => {
  it("aviso de bloco na hora do início", () => {
    const [a] = avisosNoMinuto(ctx({ minuto: hm(17, 30) }));
    expect(a).toMatchObject({ kind: "bloco", corpo: "Agora: Programar (17:30–18:30)" });
  });
  it("lembrete de 5 min avisa antes", () => {
    const lembretes = { ...ctx({}).lembretes, Programar: 5 };
    expect(avisosNoMinuto(ctx({ minuto: hm(17, 25), lembretes }))[0]?.corpo).toBe(
      "Em 5 min: Programar (17:30–18:30)",
    );
    expect(avisosNoMinuto(ctx({ minuto: hm(17, 30), lembretes }))).toHaveLength(0);
  });
  it("sem lembrete, sem aviso", () => {
    const lembretes = { ...ctx({}).lembretes, Programar: null };
    expect(avisosNoMinuto(ctx({ minuto: hm(17, 30), lembretes }))).toHaveLength(0);
  });
  it("treino tem o texto próprio e abre o Corpo", () => {
    const [a] = avisosNoMinuto(ctx({ minuto: hm(16, 30) }));
    expect(a).toMatchObject({
      kind: "treino",
      corpo: "Hora do treino: 4 exercícios na série de hoje",
      url: "/corpo",
    });
  });
  it("sem aviso de treino no dia de descanso", () => {
    expect(avisosNoMinuto(ctx({ minuto: hm(16, 30), restWeekday: 1 }))).toHaveLength(0);
  });
  it("bloco só avisa nos dias dele", () => {
    expect(avisosNoMinuto(ctx({ minuto: hm(17, 30), diaSemana: 2 }))[0]?.corpo).toContain(
      "Canal",
    );
  });
  it("desligar blocos não desliga fechar o dia", () => {
    expect(avisosNoMinuto(ctx({ minuto: hm(17, 30), notifyBlocks: false }))).toHaveLength(
      0,
    );
    expect(avisosNoMinuto(ctx({ minuto: hm(22), notifyBlocks: false }))[0]).toMatchObject(
      {
        kind: "fechar",
        corpo: "Hora de fechar o dia",
      },
    );
  });
  it("o bloco Fechar o dia não gera aviso de bloco duplicado", () => {
    expect(avisosNoMinuto(ctx({ minuto: hm(22) }))).toHaveLength(1);
  });
  it("nenhum aviso depois do dia fechado", () => {
    expect(avisosNoMinuto(ctx({ minuto: hm(17, 30), diaFechado: true }))).toHaveLength(0);
    expect(avisosNoMinuto(ctx({ minuto: hm(22), diaFechado: true }))).toHaveLength(0);
  });
  it("água: a cada 2h das 9h às 21h, só abaixo da meta", () => {
    expect(minutosDeAgua()).toEqual([540, 660, 780, 900, 1020, 1140, 1260]);
    expect(avisosNoMinuto(ctx({ minuto: hm(11), copos: 4 }))[0]?.corpo).toBe(
      "Faltam 2 copos pra sua meta de água",
    );
    expect(avisosNoMinuto(ctx({ minuto: hm(11), copos: 5 }))[0]?.corpo).toBe(
      "Falta 1 copo pra sua meta de água",
    );
    expect(avisosNoMinuto(ctx({ minuto: hm(11), copos: 6 }))).toHaveLength(0);
    expect(avisosNoMinuto(ctx({ minuto: hm(10) }))).toHaveLength(0);
    expect(avisosNoMinuto(ctx({ minuto: hm(11), notifyWater: false }))).toHaveLength(0);
  });
  it("no mesmo minuto o bloco ganha da água", () => {
    const blocos = [...ROTINA, b("Estudo", hm(11), hm(12), [1])];
    const lembretes = { ...ctx({}).lembretes, Estudo: 0 };
    const r = avisosNoMinuto(ctx({ minuto: hm(11), blocos, lembretes, copos: 0 }));
    expect(r).toHaveLength(1);
    expect(r[0].kind).toBe("bloco");
  });
  it("destrave de manhã, agendado para 07:00 (chave estável)", () => {
    const destraves = [{ id: "h1", nome: "Ler 10 páginas" }];
    const a = avisosNoMinuto(ctx({ minuto: hm(8, 12), destraves }))[0];
    expect(a).toMatchObject({
      kind: "destrave",
      corpo: "Novo hábito liberado: Ler 10 páginas",
      agendadoMin: hm(7),
      url: "/trilha",
    });
    expect(avisosNoMinuto(ctx({ minuto: hm(6, 59), destraves }))).toHaveLength(0);
    expect(avisosNoMinuto(ctx({ minuto: hm(12), destraves }))).toHaveLength(0);
  });
});

const f = (date: string, firm: boolean) => ({ date, firm });

describe("trilha", () => {
  it("conta dias firmes seguidos até o último fechamento", () => {
    expect(
      sequenciaFirme([
        f("2026-12-10", true),
        f("2026-12-11", true),
        f("2026-12-12", true),
      ]),
    ).toBe(3);
  });
  it("um dia não firme zera", () => {
    expect(
      sequenciaFirme([
        f("2026-12-10", true),
        f("2026-12-11", false),
        f("2026-12-12", true),
      ]),
    ).toBe(1);
    expect(
      sequenciaFirme([
        f("2026-12-10", true),
        f("2026-12-11", true),
        f("2026-12-12", false),
      ]),
    ).toBe(0);
  });
  it("buraco entre dias interrompe", () => {
    expect(sequenciaFirme([f("2026-12-08", true), f("2026-12-10", true)])).toBe(1);
  });
  it("só conta a partir do último destrave", () => {
    const todos = ["10", "11", "12", "13"].map((d) => f(`2026-12-${d}`, true));
    expect(sequenciaFirme(todos)).toBe(4);
    expect(sequenciaFirme(todos, "2026-12-12")).toBe(2);
    expect(sequenciaFirme(todos, "2026-12-14")).toBe(0);
  });
  it("7 dias firmes destravam; 6 não", () => {
    const dias = (n: number) =>
      Array.from({ length: n }, (_, i) => f(somarDias("2026-12-01", i), true));
    expect(deveDestravar(sequenciaFirme(dias(6)))).toBe(false);
    expect(deveDestravar(sequenciaFirme(dias(7)))).toBe(true);
    expect(diasParaDestravar(3)).toBe(4);
    expect(diasParaDestravar(9)).toBe(0);
  });
  it("sequência de um hábito termina hoje ou ontem", () => {
    const feitos = new Set(["2026-12-14", "2026-12-15"]);
    expect(sequenciaDoHabito(feitos, "2026-12-16")).toBe(2); // hoje ainda não marcado
    expect(sequenciaDoHabito(new Set([...feitos, "2026-12-16"]), "2026-12-16")).toBe(3);
    expect(sequenciaDoHabito(new Set(["2026-12-10"]), "2026-12-16")).toBe(0);
  });
});

describe("fechamento", () => {
  it("bloco ligado conta pelo hábito; bloco sem hábito conta pelo horário", () => {
    const seg = ROTINA.filter((x) => x.weekdays.includes(1));
    // Às 22:00, tudo já passou. Treino ligado ao hábito não marcado fica de fora.
    expect(blocosCumpridos(seg, new Set(), hm(22))).toEqual({ feitos: 4, total: 5 });
    expect(blocosCumpridos(seg, new Set(["h-treino"]), hm(22))).toEqual({
      feitos: 5,
      total: 5,
    });
    // Fechando às 18:00, Programar e Faculdade ainda não terminaram.
    expect(blocosCumpridos(seg, new Set(["h-treino"]), hm(18)).feitos).toBe(3);
  });
  it("done-list de ontem: editável até o fim de hoje", () => {
    expect(podeEditarDoneList("2026-12-14", "2026-12-14")).toBe(true);
    expect(podeEditarDoneList("2026-12-14", "2026-12-15")).toBe(true);
    expect(podeEditarDoneList("2026-12-14", "2026-12-16")).toBe(false);
  });
  it("uma linha, um item", () => {
    expect(itensDaDoneList("- terminei a tela\n\n  estudei 1h  \n• corri")).toEqual([
      "terminei a tela",
      "estudei 1h",
      "corri",
    ]);
  });
  it("relatório no formato do brief", () => {
    expect(
      montarRelatorio({
        dia: "2026-12-14",
        habitosFeitos: 5,
        habitosTotal: 5,
        blocosFeitos: 3,
        blocosTotal: 4,
        doneList: ["terminei a tela", "estudei 1h"],
        sequencia: 4,
        gastoCents: 0,
      }),
    ).toBe(
      "Seu Dia · seg 14/12 — 5/5 hábitos · 3 de 4 blocos · Done-list: terminei a tela; estudei 1h · Sequência: 4 dias",
    );
  });
  it("relatório sem done-list e com gasto do dia (nunca saldo)", () => {
    const t = montarRelatorio({
      dia: "2026-12-14",
      habitosFeitos: 2,
      habitosTotal: 3,
      blocosFeitos: 1,
      blocosTotal: 1,
      doneList: [],
      sequencia: 1,
      gastoCents: 650,
    });
    expect(t).toBe(
      "Seu Dia · seg 14/12 — 2/3 hábitos · 1 de 1 blocos · Gasto: R$ 6,50 · Sequência: 1 dia",
    );
    expect(t.toLowerCase()).not.toContain("saldo");
  });
  it("link do WhatsApp", () => {
    expect(linkDoWhatsapp("(85) 99999-1234", "oi")).toBe(
      "https://wa.me/5585999991234?text=oi",
    );
    expect(linkDoWhatsapp("+55 85 99999-1234", "a b")).toBe(
      "https://wa.me/5585999991234?text=a%20b",
    );
    expect(linkDoWhatsapp("123", "oi")).toBeNull();
    expect(linkDoWhatsapp("", "oi")).toBeNull();
  });
});

describe("água", () => {
  it("litros", () => {
    expect(litros(6, 250)).toBe("1,5 L");
    expect(litros(8, 250)).toBe("2 L");
    expect(litros(4, 200)).toBe("0,8 L");
    expect(litros(0, 250)).toBe("0 L");
  });
});
