// Validações puras de cadastro (sem banco), testadas em validacao.test.ts.
import { SENHA_MAX, SENHA_MIN } from "./limites";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizarEmail(texto: unknown): string {
  return String(texto ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 200);
}

export const emailValido = (email: string) => email.length <= 200 && EMAIL.test(email);

/** Nome provisório tirado do e-mail: "ana.silva@x.com" vira "Ana Silva". */
export function nomeDoEmail(email: string): string {
  const parte = email
    .split("@")[0]
    .replace(/[._+\-]+/g, " ")
    .replace(/\d+/g, "")
    .trim();
  const nome = parte
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ")
    .slice(0, 60);
  return nome || "Você";
}

/** Só os 6 dígitos do código, ou null se não tiver 6. */
export function codigoDigitado(texto: unknown): string | null {
  const so = String(texto ?? "").replace(/\D/g, "");
  return so.length === 6 ? so : null;
}

/** Devolve a mensagem de erro, ou null se a senha serve. */
export function problemaNaSenha(senha: string, confirmacao?: string): string | null {
  if (senha.length < SENHA_MIN) return `Use pelo menos ${SENHA_MIN} caracteres.`;
  if (senha.length > SENHA_MAX) return "A senha ficou longa demais.";
  if (/^(.)\1+$/.test(senha)) return "Escolha uma senha menos repetitiva.";
  if (confirmacao !== undefined && senha !== confirmacao)
    return "As duas senhas não são iguais.";
  return null;
}

export function fusoValido(fuso: unknown): string {
  try {
    const f = String(fuso ?? "");
    new Intl.DateTimeFormat("pt-BR", { timeZone: f });
    return f;
  } catch {
    return "America/Sao_Paulo";
  }
}
