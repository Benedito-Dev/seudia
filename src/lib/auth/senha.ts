import "server-only";
import { hash, verify } from "@node-rs/argon2";

export const hashDaSenha = (senha: string) => hash(senha);

/** Compara a senha com o hash guardado. Qualquer erro vira "não bate". */
export async function senhaConfere(
  hashGuardado: string,
  senha: string,
): Promise<boolean> {
  try {
    return await verify(hashGuardado, senha);
  } catch {
    return false;
  }
}

// Hash de mentira, para gastar o mesmo tempo quando o e-mail não existe
// (assim a resposta não revela se a conta existe).
let falso: Promise<string> | null = null;
export async function gastarTempoDeSenha(senha: string) {
  falso ??= hash("senha-que-ninguem-usa-" + Math.random());
  await senhaConfere(await falso, senha);
}
