-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "seudia";

-- CreateEnum
CREATE TYPE "seudia"."ThemeChoice" AS ENUM ('sistema', 'claro', 'escuro');

-- CreateEnum
CREATE TYPE "seudia"."HabitFrequency" AS ENUM ('diaria', 'semanal');

-- CreateEnum
CREATE TYPE "seudia"."HabitMeasure" AS ENUM ('feito', 'quantidade', 'minutos');

-- CreateEnum
CREATE TYPE "seudia"."HabitStatus" AS ENUM ('biblioteca', 'fila', 'proximo', 'ativo', 'pausado');

-- CreateEnum
CREATE TYPE "seudia"."BlockKind" AS ENUM ('normal', 'treino', 'fechar');

-- CreateEnum
CREATE TYPE "seudia"."ExerciseUnit" AS ENUM ('repeticoes', 'minutos');

-- CreateEnum
CREATE TYPE "seudia"."MealSlot" AS ENUM ('cafe', 'almoco', 'lanche', 'jantar');

-- CreateEnum
CREATE TYPE "seudia"."CloseOrigin" AS ENUM ('usuario', 'automatico');

-- CreateEnum
CREATE TYPE "seudia"."NotificationKind" AS ENUM ('bloco', 'treino', 'agua', 'fechar', 'destrave');

-- CreateTable
CREATE TABLE "seudia"."profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    "close_min" INTEGER NOT NULL DEFAULT 1320,
    "rest_weekday" INTEGER NOT NULL DEFAULT 0,
    "partner_name" TEXT,
    "partner_phone" TEXT,
    "send_report" BOOLEAN NOT NULL DEFAULT true,
    "water_goal_cups" INTEGER NOT NULL DEFAULT 6,
    "cup_ml" INTEGER NOT NULL DEFAULT 250,
    "theme" "seudia"."ThemeChoice" NOT NULL DEFAULT 'sistema',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."habits" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "area" TEXT,
    "description" TEXT,
    "frequency" "seudia"."HabitFrequency" NOT NULL DEFAULT 'diaria',
    "per_week" INTEGER,
    "measure" "seudia"."HabitMeasure" NOT NULL DEFAULT 'feito',
    "target" INTEGER,
    "unit" TEXT,
    "status" "seudia"."HabitStatus" NOT NULL DEFAULT 'biblioteca',
    "queue_position" INTEGER,
    "activated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "habits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."habit_checkins" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "habit_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "value" INTEGER,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "habit_checkins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."routine_blocks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "start_min" INTEGER NOT NULL,
    "end_min" INTEGER NOT NULL,
    "weekdays" INTEGER[],
    "reminder_offset" INTEGER,
    "habit_id" UUID,
    "kind" "seudia"."BlockKind" NOT NULL DEFAULT 'normal',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "routine_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."workout_exercises" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "target" INTEGER NOT NULL,
    "unit" "seudia"."ExerciseUnit" NOT NULL,
    "step" INTEGER NOT NULL DEFAULT 1,
    "position" INTEGER NOT NULL,
    "valid_from" DATE NOT NULL,
    "valid_until" DATE,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workout_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."workout_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "exercise_id" UUID,
    "name" TEXT NOT NULL,
    "value" INTEGER,
    "is_extra" BOOLEAN NOT NULL DEFAULT false,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workout_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."water_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "cups" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "water_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."meals" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "slot" "seudia"."MealSlot" NOT NULL,
    "description" TEXT NOT NULL,
    "eaten_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "meals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."notes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."day_closes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "habits_done" INTEGER NOT NULL,
    "habits_total" INTEGER NOT NULL,
    "firm" BOOLEAN NOT NULL,
    "blocks_done" INTEGER NOT NULL,
    "blocks_total" INTEGER NOT NULL,
    "done_list" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "spent_cents" INTEGER NOT NULL DEFAULT 0,
    "streak_after" INTEGER NOT NULL,
    "closed_by" "seudia"."CloseOrigin" NOT NULL,
    "closed_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "day_closes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."push_subscriptions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "endpoint" TEXT NOT NULL,
    "keys" JSONB NOT NULL,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seudia"."notification_log" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" "seudia"."NotificationKind" NOT NULL,
    "ref_id" TEXT NOT NULL DEFAULT '',
    "scheduled_for" TIMESTAMPTZ(6) NOT NULL,
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "notification_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_user_id_key" ON "seudia"."profiles"("user_id");

-- CreateIndex
CREATE INDEX "habits_user_id_status_idx" ON "seudia"."habits"("user_id", "status");

-- CreateIndex
CREATE INDEX "habit_checkins_user_id_date_idx" ON "seudia"."habit_checkins"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "habit_checkins_habit_id_date_key" ON "seudia"."habit_checkins"("habit_id", "date");

-- CreateIndex
CREATE INDEX "routine_blocks_user_id_idx" ON "seudia"."routine_blocks"("user_id");

-- CreateIndex
CREATE INDEX "workout_exercises_user_id_valid_from_idx" ON "seudia"."workout_exercises"("user_id", "valid_from");

-- CreateIndex
CREATE INDEX "workout_logs_user_id_date_idx" ON "seudia"."workout_logs"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "water_logs_user_id_date_key" ON "seudia"."water_logs"("user_id", "date");

-- CreateIndex
CREATE INDEX "meals_user_id_date_idx" ON "seudia"."meals"("user_id", "date");

-- CreateIndex
CREATE INDEX "notes_user_id_date_idx" ON "seudia"."notes"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "day_closes_user_id_date_key" ON "seudia"."day_closes"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "seudia"."push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_user_id_idx" ON "seudia"."push_subscriptions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_log_user_id_kind_ref_id_scheduled_for_key" ON "seudia"."notification_log"("user_id", "kind", "ref_id", "scheduled_for");

-- AddForeignKey
ALTER TABLE "seudia"."habit_checkins" ADD CONSTRAINT "habit_checkins_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "seudia"."habits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seudia"."routine_blocks" ADD CONSTRAINT "routine_blocks_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "seudia"."habits"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seudia"."workout_logs" ADD CONSTRAINT "workout_logs_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "seudia"."workout_exercises"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ───────────── Regras que o Prisma não expressa ─────────────

-- Só um hábito com status "proximo" por usuário.
CREATE UNIQUE INDEX "habits_one_next_per_user"
  ON "seudia"."habits" ("user_id")
  WHERE "status" = 'proximo';

-- Validações de faixa. A regra de verdade (sobreposição de blocos, 30 min depois
-- do treino) fica no servidor; aqui só impedimos dado impossível.
ALTER TABLE "seudia"."profiles"
  ADD CONSTRAINT "profiles_close_min_range" CHECK ("close_min" BETWEEN 0 AND 1439),
  ADD CONSTRAINT "profiles_rest_weekday_range" CHECK ("rest_weekday" BETWEEN 0 AND 6),
  ADD CONSTRAINT "profiles_water_goal_positive" CHECK ("water_goal_cups" > 0),
  ADD CONSTRAINT "profiles_cup_ml_allowed" CHECK ("cup_ml" IN (200, 250, 300));

ALTER TABLE "seudia"."habits"
  ADD CONSTRAINT "habits_per_week_range" CHECK ("per_week" IS NULL OR "per_week" BETWEEN 1 AND 7);

ALTER TABLE "seudia"."routine_blocks"
  ADD CONSTRAINT "routine_blocks_time_range" CHECK (
    "start_min" BETWEEN 0 AND 1439 AND "end_min" BETWEEN 1 AND 1440 AND "start_min" < "end_min"
  ),
  ADD CONSTRAINT "routine_blocks_weekdays_valid" CHECK (
    cardinality("weekdays") > 0 AND "weekdays" <@ ARRAY[0, 1, 2, 3, 4, 5, 6]
  ),
  ADD CONSTRAINT "routine_blocks_reminder_allowed" CHECK (
    "reminder_offset" IS NULL OR "reminder_offset" IN (0, 5, 15)
  );

ALTER TABLE "seudia"."workout_logs"
  ADD CONSTRAINT "workout_logs_extra_has_no_exercise" CHECK (NOT "is_extra" OR "exercise_id" IS NULL);

ALTER TABLE "seudia"."water_logs"
  ADD CONSTRAINT "water_logs_cups_nonneg" CHECK ("cups" >= 0);
