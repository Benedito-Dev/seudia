import "server-only";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** O MVP tem um usuário só; o id dele vem do ambiente (toda tabela tem user_id). */
export function usuarioId(): string {
  const id = process.env.APP_USER_ID;
  if (!id || !UUID.test(id)) {
    throw new Error("APP_USER_ID ausente ou inválido (precisa ser um UUID).");
  }
  return id;
}
