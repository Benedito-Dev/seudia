import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Um client por processo. Em dev o hot reload recarregaria o módulo e abriria
// conexões demais, então guardamos o client em globalThis.
const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

function criarClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não definida.");
  // As tabelas do Seu Dia estão no schema "seudia" (cada modelo tem @@schema).
  // DATABASE_POOL_MAX é opcional: limita as conexões abertas (padrão do driver: 10).
  const max = process.env.DATABASE_POOL_MAX
    ? Number(process.env.DATABASE_POOL_MAX)
    : undefined;
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, max }) });
}

function cliente(): PrismaClient {
  globalParaPrisma.prisma ??= criarClient();
  return globalParaPrisma.prisma;
}

// A conexão só abre no primeiro uso: o build do Next importa os módulos antes
// de existir banco, e não deve falhar por isso.
export const db = new Proxy({} as PrismaClient, {
  get: (_alvo, propriedade) => Reflect.get(cliente(), propriedade),
});
