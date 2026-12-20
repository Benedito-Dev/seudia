-- Banco de 12 para 11 tabelas.
--   1. profiles vira users; o id passa a ser o id do usuário.
--   2. water_logs sai; os copos passam a ser habit_checkins.value do hábito de água.
-- O Prisma roda o arquivo inteiro como uma transação: se qualquer passo falhar
-- (inclusive a trava de segurança do passo 2.4), nada fica pela metade.

-- ═══════════════ 1. profiles vira users ═══════════════

-- Nenhuma tabela aponta para profiles.id, então trocar o valor é seguro.
UPDATE "seudia"."profiles" SET "id" = "user_id" WHERE "id" <> "user_id";

ALTER TABLE "seudia"."profiles" RENAME TO "users";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_pkey" TO "users_pkey";

DROP INDEX "seudia"."profiles_user_id_key";
ALTER TABLE "seudia"."users" DROP COLUMN "user_id";

-- Só para o nome refletir a tabela.
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_close_min_range" TO "users_close_min_range";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_rest_weekday_range" TO "users_rest_weekday_range";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_water_goal_positive" TO "users_water_goal_positive";
ALTER TABLE "seudia"."users" RENAME CONSTRAINT "profiles_cup_ml_allowed" TO "users_cup_ml_allowed";

-- ═══════════════ 2. água passa para habit_checkins.value ═══════════════

-- 2.1 Bancos semeados antes da Fase 4 não têm auto_source. Preenche como o seed faz,
--     escolhendo no máximo um hábito por usuário.
UPDATE "seudia"."habits" SET "auto_source" = 'agua'
WHERE "id" IN (
  SELECT DISTINCT ON ("user_id") "id" FROM "seudia"."habits"
  WHERE "auto_source" IS NULL AND "name" LIKE 'Beber%'
    AND "user_id" NOT IN (SELECT "user_id" FROM "seudia"."habits" WHERE "auto_source" = 'agua')
  ORDER BY "user_id", "created_at", "id"
);
UPDATE "seudia"."habits" SET "auto_source" = 'treino'
WHERE "id" IN (
  SELECT DISTINCT ON ("user_id") "id" FROM "seudia"."habits"
  WHERE "auto_source" IS NULL AND "name" = 'Treino'
    AND "user_id" NOT IN (SELECT "user_id" FROM "seudia"."habits" WHERE "auto_source" = 'treino')
  ORDER BY "user_id", "created_at", "id"
);

-- 2.2 Quem tem copos registrados mas nenhum hábito de água ganha um (fora da trilha).
INSERT INTO "seudia"."habits"
  ("id", "user_id", "name", "area", "measure", "target", "unit", "status", "auto_source", "created_at", "updated_at")
SELECT gen_random_uuid(), u."id", 'Beber água', 'Corpo', 'quantidade', u."water_goal_cups", 'copos',
       'biblioteca', 'agua', now(), now()
FROM "seudia"."users" u
WHERE EXISTS (SELECT 1 FROM "seudia"."water_logs" w WHERE w."user_id" = u."id")
  AND NOT EXISTS (SELECT 1 FROM "seudia"."habits" h WHERE h."user_id" = u."id" AND h."auto_source" = 'agua');

-- 2.3 Copia os copos. Se já existe check-in no dia, só preenche value e mantém o done.
INSERT INTO "seudia"."habit_checkins"
  ("id", "user_id", "habit_id", "date", "value", "done", "created_at", "updated_at")
SELECT gen_random_uuid(), w."user_id", h."id", w."date", w."cups",
       (w."cups" >= u."water_goal_cups"), w."created_at", w."updated_at"
FROM "seudia"."water_logs" w
JOIN "seudia"."users" u ON u."id" = w."user_id"
JOIN LATERAL (
  SELECT "id" FROM "seudia"."habits"
  WHERE "user_id" = w."user_id" AND "auto_source" = 'agua'
  ORDER BY "created_at", "id" LIMIT 1
) h ON true
ON CONFLICT ("habit_id", "date") DO UPDATE
  SET "value" = EXCLUDED."value", "updated_at" = now();

-- 2.4 Trava de segurança: se algum dia de water_logs não tiver o mesmo número em
--     habit_checkins, a migração inteira falha e nada é descartado.
DO $$
DECLARE faltam integer;
BEGIN
  SELECT count(*) INTO faltam
  FROM "seudia"."water_logs" w
  WHERE NOT EXISTS (
    SELECT 1 FROM "seudia"."habit_checkins" c
    JOIN "seudia"."habits" h ON h."id" = c."habit_id"
    WHERE h."auto_source" = 'agua' AND h."user_id" = w."user_id"
      AND c."date" = w."date" AND c."value" = w."cups"
  );
  IF faltam > 0 THEN
    RAISE EXCEPTION 'water_logs: % dia(s) sem copia em habit_checkins.value', faltam;
  END IF;
END $$;

-- 2.5 Regras que o Prisma não expressa.
CREATE UNIQUE INDEX "habits_one_water_per_user"
  ON "seudia"."habits" ("user_id")
  WHERE "auto_source" = 'agua';

ALTER TABLE "seudia"."habit_checkins"
  ADD CONSTRAINT "habit_checkins_value_nonneg" CHECK ("value" IS NULL OR "value" >= 0);

-- 2.6 Só agora a tabela antiga sai (leva junto o índice e o CHECK dela).
DROP TABLE "seudia"."water_logs";
