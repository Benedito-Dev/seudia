import { defineConfig, devices } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "iphone", use: { ...devices["iPhone 14"] } }],
  webServer: {
    command: `npm run build && npm run start -- --port ${port}`,
    timeout: 180_000,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    env: {
      // Só o seed usa o e-mail e o hash; o login procura a conta no banco.
      APP_EMAIL: "teste@seudia.app",
      // Hash argon2 da senha de teste "senha-de-teste".
      APP_PASSWORD_HASH:
        "$argon2id$v=19$m=19456,t=2,p=1$L94VqqroVLYaPZLU9SVF3g$Z2c8gZ6FRyVY/eHTOJ1abRh/XZ/UOjlNcUaFhoXsEXs",
      // Testes que usam o banco só rodam se estas variáveis existirem (use um branch de teste do Neon).
      ...(process.env.E2E_DATABASE_URL
        ? {
            DATABASE_URL: process.env.E2E_DATABASE_URL,
            APP_USER_ID: process.env.E2E_APP_USER_ID ?? "",
          }
        : {}),
    },
  },
});
