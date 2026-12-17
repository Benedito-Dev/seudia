// O que a pessoa devia estar fazendo agora, a partir dos blocos da rotina.

export type Bloco = {
  id: string;
  name: string;
  startMin: number;
  endMin: number;
  weekdays: number[];
  habitId: string | null;
  kind: "normal" | "treino" | "fechar";
};

export type Agora =
  | { tipo: "atual"; bloco: Bloco }
  | { tipo: "proximo"; bloco: Bloco }
  | { tipo: "nenhum" };

export function blocosDoDia(blocos: Bloco[], diaSemana: number): Bloco[] {
  return blocos
    .filter((b) => b.weekdays.includes(diaSemana))
    .sort((a, b) => a.startMin - b.startMin);
}

/**
 * Bloco atual (início inclusive, fim exclusivo), ou o próximo de hoje,
 * ou nenhum se não sobrou nada no dia.
 */
export function agora(blocos: Bloco[], diaSemana: number, minutos: number): Agora {
  const hoje = blocosDoDia(blocos, diaSemana);
  const atual = hoje.find((b) => b.startMin <= minutos && minutos < b.endMin);
  if (atual) return { tipo: "atual", bloco: atual };
  const proximo = hoje.find((b) => b.startMin > minutos);
  if (proximo) return { tipo: "proximo", bloco: proximo };
  return { tipo: "nenhum" };
}
