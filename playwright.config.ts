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
      APP_PASSWORD: "senha-de-teste",
      SESSION_SECRET: "segredo-de-teste-com-mais-de-32-caracteres",
    },
  },
});
