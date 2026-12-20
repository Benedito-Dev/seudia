-- Contas de vários usuários: e-mail e senha em users; código de confirmação por e-mail.

-- AlterTable
ALTER TABLE "seudia"."users" ADD COLUMN     "email" TEXT,
ADD COLUMN     "password_hash" TEXT;

-- CreateTable
CREATE TABLE "seudia"."email_codes" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "password_hash" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "ip" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "seudia"."users"("email");

-- CreateIndex
CREATE INDEX "email_codes_email_created_at_idx" ON "seudia"."email_codes"("email", "created_at");

-- CreateIndex
CREATE INDEX "email_codes_ip_created_at_idx" ON "seudia"."email_codes"("ip", "created_at");
