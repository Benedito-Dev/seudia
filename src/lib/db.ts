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
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

export const db = globalParaPrisma.prisma ?? criarClient();

if (process.env.NODE_ENV !== "production") globalParaPrisma.prisma = db;
