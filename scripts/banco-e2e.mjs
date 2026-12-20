// Sobe um Postgres descartável (PGlite) em memória, com as migrações aplicadas e o seed rodado,
// para os testes e2e. Nunca toca na Neon. Fica rodando até você apertar Ctrl+C.
//   node scripts/banco-e2e.mjs            (porta 5433)
// Depois, em outro terminal:
//   E2E_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable \
//   E2E_APP_USER_ID=<mesmo id> npm run test:e2e
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const PORTA = Number(process.env.PORTA ?? 5433);
const USER_ID = process.env.E2E_APP_USER_ID ?? "11111111-2222-4333-8444-555555555555";
const URL = `postgresql://postgres:postgres@127.0.0.1:${PORTA}/postgres?sslmode=disable`;

const pg = await PGlite.create();
const pasta = path.resolve("prisma/migrations");
for (const nome of fs
  .readdirSync(pasta)
  .filter((n) => !n.includes("."))
  .sort()) {
  await pg.exec(fs.readFileSync(path.join(pasta, nome, "migration.sql"), "utf8"));
}
const servidor = new PGLiteSocketServer({ db: pg, port: PORTA, host: "127.0.0.1" });
await servidor.start();

// O seed lê DIRECT_URL antes de DATABASE_URL: trocamos as duas para o banco descartável.
const { execFile } = await import("node:child_process");
await new Promise((ok, falha) =>
  execFile(
    "npx",
    ["tsx", "prisma/seed.ts"],
    {
      shell: true,
      env: {
        ...process.env,
        DATABASE_URL: URL,
        DIRECT_URL: URL,
        APP_USER_ID: USER_ID,
        DATABASE_POOL_MAX: "1",
      },
    },
    (e, out, err) => {
      console.log(out, err);
      if (e) falha(e);
      else ok();
    },
  ),
);
console.log(`Banco descartável pronto em ${URL}\nE2E_APP_USER_ID=${USER_ID}`);
process.on("SIGINT", async () => {
  await servidor.stop();
  await pg.close();
  process.exit(0);
});
