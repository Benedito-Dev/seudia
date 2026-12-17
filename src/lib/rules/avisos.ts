// Decide quais avisos saem em um minuto do dia. Função pura: quem chama cuida
// de buscar os dados, evitar repetição (notification_log) e enviar.
import { horaCurta, horaDeFechar } from "./dia";
import type { Bloco } from "./rotina";

export type TipoAviso = "bloco" | "treino" | "agua" | "fechar" | "destrave";

export type AvisoDevido = {
  kind: TipoAviso;
  refId: string;
  /** Minuto do dia em que o aviso estava marcado (base da chave contra repetição). */
  agendadoMin: number;
  corpo: string;
  url: string;
};

export type ContextoAvisos = {
  minuto: number;
  diaSemana: number;
  blocos: Bloco[];
  notifyBlocks: boolean;
  notifyWater: boolean;
  closeMin: number;
  restWeekday: number;
  copos: number;
  metaCopos: number;
  exerciciosDeHoje: number;
  diaFechado: boolean;
  /** Hábitos liberados hoje que ainda não foram anunciados. */
  destraves: { id: string; nome: string }[];
  /** Reminders por bloco: id do bloco -> minutos antes (null = sem lembrete). */
  lembretes: Record<string, number | null>;
};

export const HORA_DO_DESTRAVE = 7 * 60;
const PRIMEIRA_AGUA = 9 * 60;
const ULTIMA_AGUA = 21 * 60;

export function minutosDeAgua(): number[] {
  const out: number[] = [];
  for (let m = PRIMEIRA_AGUA; m <= ULTIMA_AGUA; m += 120) out.push(m);
  return out;
}

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

/**
 * Avisos que valem exatamente para este minuto. No máximo um: se dois cairiam
 * juntos, o de bloco ganha e o de água espera o próximo ciclo.
 */
export function avisosNoMinuto(ctx: ContextoAvisos): AvisoDevido[] {
  if (ctx.diaFechado) return [];
  const candidatos: AvisoDevido[] = [];

  // Blocos (e o aviso do Treino, que é um bloco do tipo treino).
  if (ctx.notifyBlocks) {
    for (const b of ctx.blocos) {
      if (!b.weekdays.includes(ctx.diaSemana) || b.kind === "fechar") continue;
      const antes = ctx.lembretes[b.id];
      if (antes === null || antes === undefined) continue;
      if (b.startMin - antes !== ctx.minuto) continue;

      if (b.kind === "treino") {
        if (ctx.diaSemana === ctx.restWeekday) continue; // dia de descanso
        const n = ctx.exerciciosDeHoje;
        candidatos.push({
          kind: "treino",
          refId: b.id,
          agendadoMin: ctx.minuto,
          corpo: `Hora do treino: ${n} ${plural(n, "exercício", "exercícios")} na série de hoje`,
          url: "/corpo",
        });
      } else {
        const faixa = `${horaCurta(b.startMin)}–${horaCurta(b.endMin)}`;
        const prefixo = antes === 0 ? "Agora" : `Em ${antes} min`;
        candidatos.push({
          kind: "bloco",
          refId: b.id,
          agendadoMin: ctx.minuto,
          corpo: `${prefixo}: ${b.name} (${faixa})`,
          url: "/",
        });
      }
    }
  }

  if (candidatos.length > 0) return [candidatos[0]];

  // Fechar o dia: não dá para desligar.
  if (ctx.minuto === horaDeFechar(ctx.closeMin)) {
    return [
      {
        kind: "fechar",
        refId: "",
        agendadoMin: ctx.minuto,
        corpo: "Hora de fechar o dia",
        url: "/fechar",
      },
    ];
  }

  // Destrave: de manhã, uma vez por hábito liberado.
  if (
    ctx.minuto >= HORA_DO_DESTRAVE &&
    ctx.minuto < 12 * 60 &&
    ctx.destraves.length > 0
  ) {
    const d = ctx.destraves[0];
    return [
      {
        kind: "destrave",
        refId: d.id,
        agendadoMin: HORA_DO_DESTRAVE,
        corpo: `Novo hábito liberado: ${d.nome}`,
        url: "/trilha",
      },
    ];
  }

  // Água: a cada 2 h, das 9h às 21h, só abaixo da meta.
  if (
    ctx.notifyWater &&
    minutosDeAgua().includes(ctx.minuto) &&
    ctx.copos < ctx.metaCopos
  ) {
    const falta = ctx.metaCopos - ctx.copos;
    return [
      {
        kind: "agua",
        refId: "",
        agendadoMin: ctx.minuto,
        corpo: `${plural(falta, "Falta", "Faltam")} ${falta} ${plural(falta, "copo", "copos")} pra sua meta de água`,
        url: "/corpo",
      },
    ];
  }

  return [];
}
