import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { afterAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { criarPg } from "./banco";

// M8: depois de aplicar todas as migrações, o schema.prisma não pode pedir nada a mais.
describe("migrações x schema.prisma", () => {
  let servidor: PGLiteSocketServer | undefined;
  let pg: PGlite | undefined;
  afterAll(async () => {
    await servidor?.stop();
    await pg?.close();
  });

  it("M8 o diff vem vazio", async () => {
    pg = await criarPg();
    servidor = new PGLiteSocketServer({ db: pg, port: 15990, host: "127.0.0.1" });
    await servidor.start();
    // Assíncrono de propósito: o banco de teste roda neste mesmo processo e precisa responder.
    const { stdout: saida } = await promisify(execFile)(
      "npx",
      [
        "prisma",
        "migrate",
        "diff",
        "--config",
        "src/test/prisma-teste.config.ts",
        "--from-config-datasource",
        "--to-schema",
        "prisma/schema.prisma",
        "--script",
      ],
      { encoding: "utf8", shell: true },
    );
    expect(saida).toMatch(/empty migration|-- This is an empty migration/i);
  }, 120_000);
});
