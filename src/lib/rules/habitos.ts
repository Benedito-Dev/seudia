// Quais hábitos contam hoje e quanto já foi feito.

export type HabitoDoDia = { id: string; done: boolean };

/**
 * O hábito de Treino não conta no dia de descanso (padrão: domingo).
 * `idsDeTreino` são os hábitos ligados a um bloco do tipo treino.
 */
export function contaHoje(
  habitoId: string,
  diaSemana: number,
  diaDescanso: number,
  idsDeTreino: ReadonlySet<string>,
): boolean {
  return !(idsDeTreino.has(habitoId) && diaSemana === diaDescanso);
}

export function contagem(habitos: HabitoDoDia[]) {
  const total = habitos.length;
  const feitos = habitos.filter((h) => h.done).length;
  return { feitos, total, completo: total > 0 && feitos === total };
}

/** Comprimento do arco do anel (viewBox 64, raio 26). */
export const CIRCUNFERENCIA = 163.4;

export function arcoDoAnel(feitos: number, total: number): string {
  const parte = total > 0 ? (CIRCUNFERENCIA * feitos) / total : 0;
  return `${parte} ${CIRCUNFERENCIA + 1}`;
}
