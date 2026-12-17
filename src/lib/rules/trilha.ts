// A trilha: 7 dias firmes seguidos destravam o próximo hábito.
import { somarDias } from "./dia";

export const DIAS_PARA_DESTRAVAR = 7;

export type Fechamento = { date: string; firm: boolean };

/**
 * Dias firmes seguidos terminando no último fechamento. Dia sem fechamento ou
 * não firme interrompe a contagem. Com `desde`, ignora fechamentos anteriores
 * (a contagem recomeça quando um hábito novo entra).
 */
export function sequenciaFirme(fechamentos: Fechamento[], desde?: string | null): number {
  const lista = fechamentos
    .filter((f) => !desde || f.date >= desde)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  if (lista.length === 0) return 0;
  let esperado = lista[0].date;
  let n = 0;
  for (const f of lista) {
    if (f.date !== esperado || !f.firm) break;
    n += 1;
    esperado = somarDias(f.date, -1);
  }
  return n;
}

export function diasParaDestravar(progresso: number): number {
  return Math.max(0, DIAS_PARA_DESTRAVAR - progresso);
}

export function deveDestravar(progresso: number): boolean {
  return progresso >= DIAS_PARA_DESTRAVAR;
}

/** Sequência de hábito individual: dias seguidos feitos terminando hoje ou ontem. */
export function sequenciaDoHabito(diasFeitos: Set<string>, hoje: string): number {
  let dia = diasFeitos.has(hoje) ? hoje : somarDias(hoje, -1);
  let n = 0;
  while (diasFeitos.has(dia)) {
    n += 1;
    dia = somarDias(dia, -1);
  }
  return n;
}
