// Validação dos blocos da rotina: sem sobreposição e 30 min livres depois do treino.
import { horaCurta } from "./dia";
import type { Bloco } from "./rotina";

export const INTERVALO_APOS_TREINO = 30;

export type BlocoNovo = {
  id?: string;
  name: string;
  startMin: number;
  endMin: number;
  weekdays: number[];
  kind: Bloco["kind"];
};

export type Problema =
  | { tipo: "nome" }
  | { tipo: "dias" }
  | { tipo: "horario" }
  | { tipo: "conflito"; com: Bloco; sugestaoInicio: number | null }
  | { tipo: "treino"; com: Bloco; sugestaoInicio: number | null };

const dividemDia = (a: number[], b: number[]) => a.some((d) => b.includes(d));

/** Devolve o primeiro problema encontrado, ou null se o bloco pode ser salvo. */
export function validarBloco(novo: BlocoNovo, existentes: Bloco[]): Problema | null {
  if (!novo.name.trim()) return { tipo: "nome" };
  if (novo.weekdays.length === 0 || novo.weekdays.some((d) => d < 0 || d > 6)) {
    return { tipo: "dias" };
  }
  if (novo.startMin < 0 || novo.endMin > 1440 || novo.startMin >= novo.endMin) {
    return { tipo: "horario" };
  }
  const duracao = novo.endMin - novo.startMin;
  const cabe = (inicio: number) => (inicio + duracao <= 1440 ? inicio : null);
  const outros = existentes.filter(
    (b) => b.id !== novo.id && dividemDia(b.weekdays, novo.weekdays),
  );

  for (const b of outros) {
    if (novo.startMin < b.endMin && novo.endMin > b.startMin) {
      const folga = b.kind === "treino" ? INTERVALO_APOS_TREINO : 0;
      return { tipo: "conflito", com: b, sugestaoInicio: cabe(b.endMin + folga) };
    }
  }
  for (const b of outros) {
    // Bloco novo colado DEPOIS de um treino.
    if (b.kind === "treino") {
      const folga = novo.startMin - b.endMin;
      if (folga >= 0 && folga < INTERVALO_APOS_TREINO) {
        return {
          tipo: "treino",
          com: b,
          sugestaoInicio: cabe(b.endMin + INTERVALO_APOS_TREINO),
        };
      }
    }
    // Treino novo colado ANTES de outro bloco.
    if (novo.kind === "treino") {
      const folga = b.startMin - novo.endMin;
      if (folga >= 0 && folga < INTERVALO_APOS_TREINO) {
        return { tipo: "treino", com: b, sugestaoInicio: null };
      }
    }
  }
  return null;
}

export function mensagemDoProblema(p: Problema): string {
  switch (p.tipo) {
    case "nome":
      return "Dê um nome ao bloco.";
    case "dias":
      return "Escolha ao menos um dia.";
    case "horario":
      return "O fim precisa ser depois do começo.";
    case "conflito":
      return `Conflita com ${p.com.name} (${horaCurta(p.com.startMin)}–${horaCurta(p.com.endMin)}).`;
    case "treino":
      return p.com.kind === "treino"
        ? "Muito colado no Treino: deixe 30 min de intervalo depois dele."
        : `Deixe 30 min de intervalo entre o Treino e ${p.com.name}.`;
  }
}
