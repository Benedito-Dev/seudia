import { describe, expect, it } from "vitest";
import { criarPg, migracoes, sqlDaMigracao } from "./banco";

const NOVA = "20261220000000_users_e_agua_no_checkin";
const U = "11111111-2222-4333-8444-555555555555";
const PROFILE_ID = "99999999-9999-4999-8999-999999999999";

async function antes(comFases3a5: boolean) {
  const pg = await criarPg(
    comFases3a5 ? "20261217000000_fases_3_a_5" : "20261216000000_base",
  );
  return pg;
}

async function perfil(pg: Awaited<ReturnType<typeof antes>>) {
  await pg.exec(`INSERT INTO seudia.profiles (id, user_id, name, updated_at, created_at)
    VALUES ('${PROFILE_ID}', '${U}', 'B', now(), '2026-01-01T00:00:00Z')`);
}
async function habito(pg: Awaited<ReturnType<typeof antes>>, nome: string, extra = "") {
  const r = await pg.query<{ id: string }>(
    `INSERT INTO seudia.habits (id, user_id, name, measure, status, updated_at${extra ? ", " + extra.split("|")[0] : ""})
     VALUES (gen_random_uuid(), '${U}', '${nome}', 'feito', 'ativo', now()${extra ? ", " + extra.split("|")[1] : ""}) RETURNING id`,
  );
  return r.rows[0].id;
}

describe("migração users + água no check-in", () => {
  it("roda depois das fases 3 a 5", () => {
    const todas = migracoes();
    expect(todas.indexOf(NOVA)).toBe(todas.indexOf("20261217000000_fases_3_a_5") + 1);
  });

  it("M1/M2/M3 cenário Neon hoje: id vira user_id, copos copiados, auto_source preenchido", async () => {
    const pg = await antes(false); // só a base, como a Neon
    await perfil(pg);
    const h = await habito(pg, "Beber 6 copos d''água");
    await habito(pg, "Treino");
    await pg.exec(`INSERT INTO seudia.water_logs (id, user_id, date, cups, updated_at) VALUES
      (gen_random_uuid(), '${U}', '2026-12-01', 4, now()),
      (gen_random_uuid(), '${U}', '2026-12-02', 6, now())`);
    await pg.exec(sqlDaMigracao("20261217000000_fases_3_a_5"));
    await pg.exec(sqlDaMigracao(NOVA));

    const u = await pg.query<{ id: string; created_at: Date }>(
      "SELECT id, created_at FROM seudia.users",
    );
    expect(u.rows).toHaveLength(1);
    expect(u.rows[0].id).toBe(U);
    expect(u.rows[0].created_at.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    const col = await pg.query(
      "SELECT 1 FROM information_schema.columns WHERE table_schema='seudia' AND table_name='users' AND column_name='user_id'",
    );
    expect(col.rows).toHaveLength(0);
    const wl = await pg.query("SELECT to_regclass('seudia.water_logs') AS t");
    expect((wl.rows[0] as { t: unknown }).t).toBeNull();

    const c = await pg.query<{ habit_id: string; value: number; done: boolean }>(
      "SELECT habit_id, value, done FROM seudia.habit_checkins ORDER BY date",
    );
    expect(c.rows.map((r) => [r.habit_id, r.value, r.done])).toEqual([
      [h, 4, false],
      [h, 6, true],
    ]);
    const a = await pg.query<{ name: string; auto_source: string }>(
      "SELECT name, auto_source FROM seudia.habits WHERE auto_source IS NOT NULL ORDER BY auto_source::text",
    );
    expect(a.rows.map((r) => r.auto_source)).toEqual(["agua", "treino"]);
  });

  it("M4 já havia check-in no dia: preenche value e mantém done", async () => {
    const pg = await antes(true);
    await perfil(pg);
    const h = await habito(pg, "Beber água", "auto_source|'agua'");
    await pg.exec(`INSERT INTO seudia.habit_checkins (id, user_id, habit_id, date, done, updated_at)
      VALUES (gen_random_uuid(), '${U}', '${h}', '2026-12-01', true, now())`);
    await pg.exec(`INSERT INTO seudia.water_logs (id, user_id, date, cups, updated_at)
      VALUES (gen_random_uuid(), '${U}', '2026-12-01', 3, now())`);
    await pg.exec(sqlDaMigracao(NOVA));
    const c = await pg.query<{ value: number; done: boolean }>(
      "SELECT value, done FROM seudia.habit_checkins",
    );
    expect(c.rows).toEqual([{ value: 3, done: true }]);
  });

  it("M5 copos sem hábito de água: cria o hábito na biblioteca", async () => {
    const pg = await antes(true);
    await perfil(pg);
    await pg.exec(`INSERT INTO seudia.water_logs (id, user_id, date, cups, updated_at)
      VALUES (gen_random_uuid(), '${U}', '2026-12-01', 2, now())`);
    await pg.exec(sqlDaMigracao(NOVA));
    const h = await pg.query<{ status: string; auto_source: string }>(
      "SELECT status, auto_source FROM seudia.habits",
    );
    expect(h.rows).toEqual([{ status: "biblioteca", auto_source: "agua" }]);
    const c = await pg.query<{ value: number }>(
      "SELECT value FROM seudia.habit_checkins",
    );
    expect(c.rows).toEqual([{ value: 2 }]);
  });

  it("M6 dois hábitos Beber: só um vira água e o índice único existe", async () => {
    const pg = await antes(false);
    await perfil(pg);
    await habito(pg, "Beber água");
    await habito(pg, "Beber chá");
    await pg.exec(sqlDaMigracao("20261217000000_fases_3_a_5"));
    await pg.exec(sqlDaMigracao(NOVA));
    const r = await pg.query("SELECT 1 FROM seudia.habits WHERE auto_source='agua'");
    expect(r.rows).toHaveLength(1);
    await expect(
      pg.exec(`UPDATE seudia.habits SET auto_source='agua' WHERE name='Beber chá'`),
    ).rejects.toThrow();
  });

  it("M7 falha na trava: nada fica pela metade", async () => {
    const pg = await antes(true);
    await perfil(pg);
    await pg.exec(`INSERT INTO seudia.water_logs (id, user_id, date, cups, updated_at)
      VALUES (gen_random_uuid(), '${U}', '2026-12-01', 2, now())`);
    // Sabota a cópia: um gatilho que apaga o check-in recém-criado faz a trava (2.4) disparar.
    await pg.exec(`CREATE FUNCTION seudia.sabota() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$;
      CREATE TRIGGER sabota BEFORE INSERT ON seudia.habit_checkins FOR EACH ROW EXECUTE FUNCTION seudia.sabota();`);
    // O Prisma roda o arquivo como uma transação; aqui reproduzimos isso explicitamente.
    await expect(pg.exec(`BEGIN; ${sqlDaMigracao(NOVA)}; COMMIT;`)).rejects.toThrow(
      /sem copia/,
    );
    await pg.exec("ROLLBACK");
    const t = await pg.query(
      "SELECT to_regclass('seudia.water_logs') AS t, to_regclass('seudia.profiles') AS p",
    );
    const linha = t.rows[0] as { t: unknown; p: unknown };
    expect(linha.t).not.toBeNull();
    expect(linha.p).not.toBeNull();
  });

  it("A10 value negativo é recusado", async () => {
    const pg = await antes(true);
    await perfil(pg);
    await pg.exec(sqlDaMigracao(NOVA));
    const h = await habito(pg, "x");
    await expect(
      pg.exec(`INSERT INTO seudia.habit_checkins (id, user_id, habit_id, date, value, updated_at)
        VALUES (gen_random_uuid(), '${U}', '${h}', '2026-12-01', -1, now())`),
    ).rejects.toThrow();
  });
});
