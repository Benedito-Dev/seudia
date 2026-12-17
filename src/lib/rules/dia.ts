// Regras de "que dia é hoje" no fuso da pessoa. O servidor guarda tudo em UTC;
// o dia (00:00 a 23:59) só existe no fuso do perfil.
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** Dia local no formato AAAA-MM-DD. */
export function diaLocal(instante: Date, fuso: string): string {
  return formatInTimeZone(instante, fuso, "yyyy-MM-dd");
}

/** Dia da semana local: 0 = domingo … 6 = sábado. */
export function diaDaSemana(instante: Date, fuso: string): number {
  return Number(formatInTimeZone(instante, fuso, "i")) % 7; // ISO: 1 = segunda … 7 = domingo
}

/** Minutos desde 00:00 no fuso local. */
export function minutosDoDia(instante: Date, fuso: string): number {
  const [h, m] = formatInTimeZone(instante, fuso, "HH:mm").split(":").map(Number);
  return h * 60 + m;
}

export function saudacao(minutos: number): string {
  if (minutos >= 5 * 60 && minutos < 12 * 60) return "Bom dia.";
  if (minutos >= 12 * 60 && minutos < 18 * 60) return "Boa tarde.";
  return "Boa noite.";
}

/** Ex.: "Segunda, 14 de dezembro". */
export function dataPorExtenso(instante: Date, fuso: string): string {
  const dia = Number(formatInTimeZone(instante, fuso, "d"));
  const mes = Number(formatInTimeZone(instante, fuso, "M")) - 1;
  return `${DIAS[diaDaSemana(instante, fuso)]}, ${dia} de ${MESES[mes]}`;
}

/** "17:30" a partir de minutos desde 00:00. */
export function horaCurta(minutos: number): string {
  const h = String(Math.floor(minutos / 60) % 24).padStart(2, "0");
  const m = String(minutos % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** Soma (ou subtrai) dias a um dia AAAA-MM-DD, sem depender de fuso. */
export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Dia da semana (0 = domingo) de um dia AAAA-MM-DD. */
export function diaDaSemanaDe(dia: string): number {
  return new Date(`${dia}T00:00:00.000Z`).getUTCDay();
}

/** Segunda a domingo da semana que contém `dia`. */
export function semanaDe(dia: string): string[] {
  const dow = diaDaSemanaDe(dia); // 0 = domingo
  const segunda = somarDias(dia, dow === 0 ? -6 : 1 - dow);
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
}

/** Instante UTC em que o relógio de `fuso` marca `minutos` do dia `dia`. */
export function instanteLocal(dia: string, minutos: number, fuso: string): Date {
  const h = String(Math.floor(minutos / 60)).padStart(2, "0");
  const m = String(minutos % 60).padStart(2, "0");
  return fromZonedTime(`${dia}T${h}:${m}:00`, fuso);
}

/** Abreviação usada no relatório: "seg 14/12". */
export function diaCurto(dia: string): string {
  const nomes = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const [, mes, d] = dia.split("-");
  return `${nomes[diaDaSemanaDe(dia)]} ${d}/${mes}`;
}

/** Horário em que o aviso de fechar o dia sai. 00:00 (0) vira 23:59. */
export function horaDeFechar(closeMin: number): number {
  return closeMin === 0 ? 1439 : closeMin;
}
