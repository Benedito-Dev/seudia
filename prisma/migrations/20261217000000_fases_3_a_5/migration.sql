-- CreateEnum
CREATE TYPE "seudia"."HabitAuto" AS ENUM ('treino', 'agua');

-- AlterTable
ALTER TABLE "seudia"."profiles" ADD COLUMN     "notify_blocks" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notify_water" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "seudia"."habits" ADD COLUMN     "auto_source" "seudia"."HabitAuto";

-- CreateIndex
CREATE UNIQUE INDEX "meals_user_id_date_slot_key" ON "seudia"."meals"("user_id", "date", "slot");


-- Um exercício da série só tem um registro por dia (extras não têm exercício).
CREATE UNIQUE INDEX "workout_logs_one_per_exercise_day"
  ON "seudia"."workout_logs" ("exercise_id", "date")
  WHERE "exercise_id" IS NOT NULL;
