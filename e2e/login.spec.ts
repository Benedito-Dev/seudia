import { expect, test } from "@playwright/test";

test("sem sessão, a Home manda para /entrar", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByLabel("Senha")).toBeVisible();
});

test("senha errada é recusada", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Senha").fill("errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator("#erro-senha")).toHaveText("Senha incorreta.");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("senha certa abre o app e a sessão persiste", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Senha").fill("senha-de-teste");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();
});

test("sair volta para /entrar", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Senha").fill("senha-de-teste");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("manifesto e ícones abrem sem login", async ({ request }) => {
  const manifesto = await request.get("/manifest.webmanifest");
  expect(manifesto.ok()).toBe(true);
  expect((await manifesto.json()).display).toBe("standalone");
  expect((await request.get("/icons/icon-192.png")).ok()).toBe(true);
});
