// Bloqueio progressivo de login. Função pura: recebe as horas dos erros recentes e diz
// quantos segundos faltam para poder tentar de novo (0 = liberado).

export type Degrau = { erros: number; segundos: number };

/** Por IP: 5 erros param 1 min, 10 param 15 min, 20 param 1 h. */
export const DEGRAUS_POR_IP: Degrau[] = [
  { erros: 20, segundos: 60 * 60 },
  { erros: 10, segundos: 15 * 60 },
  { erros: 5, segundos: 60 },
];

/** Por e-mail os limites são 3 vezes maiores: assim quem erra o seu e-mail de longe não te tranca fora. */
export const DEGRAUS_POR_EMAIL: Degrau[] = DEGRAUS_POR_IP.map((d) => ({
  erros: d.erros * 3,
  segundos: d.segundos,
}));

/** Janela em que os erros contam. */
export const JANELA_S = 60 * 60;

export function segundosDeBloqueio(
  errosEm: Date[],
  agora: Date,
  degraus: Degrau[],
): number {
  const recentes = errosEm
    .filter((d) => agora.getTime() - d.getTime() < JANELA_S * 1000)
    .sort((a, b) => b.getTime() - a.getTime());
  const degrau = degraus.find((g) => recentes.length >= g.erros);
  if (!degrau) return 0;
  const ultimo = recentes[0].getTime();
  const resta = Math.ceil((ultimo + degrau.segundos * 1000 - agora.getTime()) / 1000);
  return Math.max(0, resta);
}
