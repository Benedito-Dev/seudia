// Sessão de usuário único: cookie com expiração assinada por HMAC-SHA256.
// Usa Web Crypto para rodar igual no proxy e nas Server Actions.

export const COOKIE_SESSAO = "seudia_sessao";
export const DURACAO_SESSAO_S = 60 * 60 * 24 * 30; // 30 dias
const VERSAO = "v1";

const encoder = new TextEncoder();

function paraBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function assinar(segredo: string, texto: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    encoder.encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const assinatura = await crypto.subtle.sign("HMAC", chave, encoder.encode(texto));
  return paraBase64Url(new Uint8Array(assinatura));
}

/** Comparação em tempo constante de duas strings de qualquer tamanho. */
export function iguaisEmTempoConstante(a: string, b: string): boolean {
  const ba = encoder.encode(a);
  const bb = encoder.encode(b);
  let diff = ba.length ^ bb.length;
  const n = Math.max(ba.length, bb.length);
  for (let i = 0; i < n; i++) diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

export async function criarToken(segredo: string, agoraS: number): Promise<string> {
  const expira = agoraS + DURACAO_SESSAO_S;
  const corpo = `${VERSAO}.${expira}`;
  return `${corpo}.${await assinar(segredo, corpo)}`;
}

export async function tokenValido(
  token: string | undefined,
  segredo: string,
  agoraS: number,
): Promise<boolean> {
  if (!token) return false;
  const partes = token.split(".");
  if (partes.length !== 3 || partes[0] !== VERSAO) return false;
  const [versao, expiraTexto, assinatura] = partes;
  if (!/^\d+$/.test(expiraTexto)) return false;
  const esperada = await assinar(segredo, `${versao}.${expiraTexto}`);
  if (!iguaisEmTempoConstante(assinatura, esperada)) return false;
  return Number(expiraTexto) > agoraS;
}
