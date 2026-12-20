import { defineConfig } from "prisma/config";

// Só para os testes: aponta para o banco descartável (PGlite), nunca lê .env nem a Neon.
export default defineConfig({
  schema: "../../prisma/schema.prisma",
  migrations: { path: "../../prisma/migrations" },
  datasource: {
    url: "postgresql://postgres:postgres@127.0.0.1:15990/postgres?sslmode=disable",
  },
});
