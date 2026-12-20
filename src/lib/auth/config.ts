// Lê as variáveis de ambiente do login. Falha alto se faltar algo:
// melhor não subir do que subir aberto.

export function lerConfigAuth(): { email: string; senha: string; segredo: string } {
  const email = process.env.APP_EMAIL?.trim().toLowerCase();
  const senha = process.env.APP_PASSWORD;
  const segredo = process.env.SESSION_SECRET;
  if (!email) throw new Error("APP_EMAIL não definida.");
  if (!senha) throw new Error("APP_PASSWORD não definida.");
  if (!segredo || segredo.length < 32) {
    throw new Error("SESSION_SECRET precisa ter pelo menos 32 caracteres.");
  }
  return { email, senha, segredo };
}
