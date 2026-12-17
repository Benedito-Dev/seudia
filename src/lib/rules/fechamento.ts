// Fechar o dia: blocos cumpridos, janela de edição da done-list e relatório.
import { diaCurto, somarDias } from "./dia";
import type { Bloco } from "./rotina";

/**
 * Bloco ligado a hábito: cumprido se o hábito foi marcado.
 * Bloco sem hábito: cumprido se o horário dele já passou quando o dia fecha.
 * O bloco "Fechar o dia" não entra na conta.
 */
export function blocosCumpridos(
  blocosDoDia: Bloco[],
  habitosFeitos: ReadonlySet<string>,
  minutoDoFechamento: number,
) {
  const contaveis = blocosDoDia.filter((b) => b.kind !== "fechar");
  const feitos = contaveis.filter((b) =>
    b.habitId ? habitosFeitos.has(b.habitId) : b.endMin <= minutoDoFechamento,
  );
  return { feitos: feitos.length, total: contaveis.length };
}

/** A done-list de um dia aceita edição até o fim do dia seguinte. */
export function podeEditarDoneList(diaFechado: string, hoje: string): boolean {
  return hoje <= somarDias(diaFechado, 1);
}

/** Separa o texto livre em itens: uma linha, um item. */
export function itensDaDoneList(texto: string): string[] {
  return texto
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•\-*]+/, "").trim())
    .filter(Boolean);
}

export type DadosRelatorio = {
  dia: string;
  habitosFeitos: number;
  habitosTotal: number;
  blocosFeitos: number;
  blocosTotal: number;
  doneList: string[];
  sequencia: number;
  gastoCents: number;
};

const reais = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;

/**
 * Ex.: "Seu Dia · seg 14/12 — 5/5 hábitos · 3 de 4 blocos · Done-list: … · Sequência: 4 dias".
 * Privacidade: só o gasto do dia; nunca saldo, dívida ou contas.
 */
export function montarRelatorio(d: DadosRelatorio): string {
  const partes = [
    `${d.habitosFeitos}/${d.habitosTotal} hábitos`,
    `${d.blocosFeitos} de ${d.blocosTotal} blocos`,
  ];
  if (d.gastoCents > 0) partes.push(`Gasto: ${reais(d.gastoCents)}`);
  if (d.doneList.length > 0) partes.push(`Done-list: ${d.doneList.join("; ")}`);
  partes.push(`Sequência: ${d.sequencia} ${d.sequencia === 1 ? "dia" : "dias"}`);
  return `Seu Dia · ${diaCurto(d.dia)} — ${partes.join(" · ")}`;
}

/** Link do WhatsApp com a mensagem pronta. Aceita número com ou sem DDI. */
export function linkDoWhatsapp(telefone: string, texto: string): string | null {
  const digitos = telefone.replace(/\D/g, "");
  if (digitos.length < 10) return null;
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
