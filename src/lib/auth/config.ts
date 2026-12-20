// Lê as variáveis de ambiente do login. Falha alto se faltar algo:
// melhor não subir do que subir aberto.
//
// A senha fica guardada só como hash argon2 (APP_PASSWORD_HASH). Texto puro
// (APP_PASSWORD) só é aceito fora de produção, para desenvolvimento.

export type ConfigAuth = { email: string; hash: string | null; senha: string | null };

export function lerConfigAuth(): ConfigAuth {
  const email = process.env.APP_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("APP_EMAIL não definida.");
  const hash = process.env.APP_PASSWORD_HASH?.trim() || null;
  const senha = process.env.APP_PASSWORD || null;
  if (hash) return { email, hash, senha: null };
  if (senha && process.env.NODE_ENV !== "production") return { email, hash: null, senha };
  throw new Error(
    "APP_PASSWORD_HASH não definida. Gere com `npm run senha` (em produção a senha em texto puro não é aceita).",
  );
}
