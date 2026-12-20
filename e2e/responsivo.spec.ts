import { expect, test } from "@playwright/test";

// Só confere a moldura (menu e largura): não precisa de banco, a tela de dados pode estar em erro.
const desktop = { viewport: { width: 1440, height: 900 } };

test.describe("computador", () => {
  test.use({ ...desktop, isMobile: false, hasTouch: false });

  test("menu fica na lateral, com nomes e com Corpo e Ajustes", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("teste@seudia.app");
    await page.getByLabel("Senha").fill("senha-de-teste");
    await page.getByRole("button", { name: "Entrar" }).click();
    const menu = page.getByRole("navigation", { name: "Principal" });
    await expect(menu).toBeVisible();
    for (const nome of ["Hoje", "Trilha", "Rotina", "Corpo", "Bolso", "Ajustes"]) {
      await expect(menu.getByRole("link", { name: nome })).toBeVisible();
    }
    const caixa = await menu.boundingBox();
    expect(caixa!.x).toBeLessThan(5); // colado na esquerda
    expect(caixa!.width).toBeGreaterThan(200);
    expect(caixa!.height).toBeGreaterThan(800); // altura toda, não uma barra baixa
    await expect(menu.getByRole("button", { name: "Sair" })).toBeVisible();
  });

  test("atalho de teclado leva à Rotina", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("teste@seudia.app");
    await page.getByLabel("Senha").fill("senha-de-teste");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();
    await page.keyboard.press("r");
    await expect(page).toHaveURL(/\/rotina$/);
  });
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("barra fica embaixo, só com 4 abas", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("teste@seudia.app");
    await page.getByLabel("Senha").fill("senha-de-teste");
    await page.getByRole("button", { name: "Entrar" }).click();
    const menu = page.getByRole("navigation", { name: "Principal" });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link")).toHaveCount(4);
    const caixa = await menu.boundingBox();
    expect(caixa!.y).toBeGreaterThan(600); // embaixo
    expect(caixa!.height).toBeLessThan(120);
  });
});
