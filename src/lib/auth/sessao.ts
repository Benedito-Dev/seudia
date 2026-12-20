// Constantes e utilitários da sessão. A sessão em si fica no banco (tabela sessions).

export const COOKIE_SESSAO = "seudia_sessao";
/** Vale no banco; renova a cada uso (no máximo uma vez por hora). */
export const DURACAO_SESSAO_S = 60 * 60 * 24 * 7; // 7 dias
/** O cookie vive mais que a sessão: quem decide a validade é o banco. */
export const DURACAO_COOKIE_S = 60 * 60 * 24 * 30;
export const RENOVAR_APOS_S = 60 * 60;

const encoder = new TextEncoder();

/** Comparação em tempo constante de duas strings de qualquer tamanho. */
export function iguaisEmTempoConstante(a: string, b: string): boolean {
  const ba = encoder.encode(a);
  const bb = encoder.encode(b);
  let diff = ba.length ^ bb.length;
  const n = Math.max(ba.length, bb.length);
  for (let i = 0; i < n; i++) diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}
