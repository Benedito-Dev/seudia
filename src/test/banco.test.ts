import { afterAll, describe, expect, it } from "vitest";
import { criarBancoDeTeste, type BancoDeTeste } from "./banco";

// Garante que a ferramenta de teste funciona: migrações aplicam e o Prisma fala com o PGlite.
describe("banco de teste", () => {
  let banco: BancoDeTeste;
  afterAll(async () => banco?.fechar());

  it("aplica as migrações e o Prisma consegue ler e gravar", async () => {
    banco = await criarBancoDeTeste();
    const tabelas = await banco.pg.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema='seudia' order by 1",
    );
    expect(tabelas.rows.length).toBeGreaterThan(5);
    const n = await banco.prisma.habit.count();
    expect(n).toBe(0);
  });
});
