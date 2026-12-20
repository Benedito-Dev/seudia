import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "src/test/vazio.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Testes com banco sobem um PGlite por arquivo; um de cada vez evita briga por memória.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
