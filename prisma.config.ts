import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// O Next lê .env.local sozinho; o CLI do Prisma não. Lemos os dois.
config({ path: ".env.local" });
config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // As migrações usam a conexão direta (sem pooler); o app usa DATABASE_URL.
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"] ?? "",
  },
});
