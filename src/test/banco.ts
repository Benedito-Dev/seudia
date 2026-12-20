// Banco descartável para testes: PGlite em memória, com as migrações aplicadas na ordem.
// Nunca toca em Neon. Cada arquivo de teste cria o seu.
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const PASTA = path.resolve(import.meta.dirname, "../../prisma/migrations");

export function migracoes(): string[] {
  return fs
    .readdirSync(PASTA, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

export function sqlDaMigracao(nome: string): string {
  return fs.readFileSync(path.join(PASTA, nome, "migration.sql"), "utf8");
}

/** Só SQL: sobe um Postgres vazio e aplica as migrações escolhidas (padrão: todas). */
export async function criarPg(ate?: string): Promise<PGlite> {
  const pg = await PGlite.create();
  for (const nome of migracoes()) {
    await pg.exec(sqlDaMigracao(nome));
    if (nome === ate) break;
  }
  return pg;
}

let porta = 15500 + Math.floor(Math.random() * 400);

export type BancoDeTeste = {
  pg: PGlite;
  prisma: PrismaClient;
  fechar: () => Promise<void>;
};

/** Sobe o banco, expõe por socket e entrega um PrismaClient (e o coloca em globalThis para o `db` do app). */
export async function criarBancoDeTeste(): Promise<BancoDeTeste> {
  const pg = await criarPg();
  const portaDele = porta++;
  const servidor = new PGLiteSocketServer({ db: pg, port: portaDele, host: "127.0.0.1" });
  await servidor.start();
  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: `postgresql://postgres:postgres@127.0.0.1:${portaDele}/postgres?sslmode=disable`,
      max: 1, // o PGlite aceita uma conexão por vez
    }),
  });
  (globalThis as unknown as { prisma?: PrismaClient }).prisma = prisma;
  return {
    pg,
    prisma,
    fechar: async () => {
      await prisma.$disconnect();
      await servidor.stop();
      await pg.close();
    },
  };
}

export const USUARIO_TESTE = "11111111-2222-4333-8444-555555555555";
