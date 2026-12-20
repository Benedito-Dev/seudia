import { expect, test } from "@playwright/test";

// Precisa de um banco de teste já com o seed rodado:
//   E2E_DATABASE_URL=... E2E_APP_USER_ID=... npm run test:e2e
test.skip(!process.env.E2E_DATABASE_URL, "Sem E2E_DATABASE_URL: teste com banco pulado.");

const foiSalvo = (page: import("@playwright/test").Page) =>
  page.waitForResponse(
    (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/",
  );

async function entrar(page: import("@playwright/test").Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill("teste@seudia.app");
  await page.getByLabel("Senha").fill("senha-de-teste");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("marcar um hábito persiste depois de recarregar", async ({ page }) => {
  await entrar(page);
  const habito = page.getByRole("button", { name: "Arrumar a cama" });
  const estavaMarcado = (await habito.getAttribute("aria-pressed")) === "true";

  const salvo = foiSalvo(page);
  await habito.click();
  await salvo;
  await expect(habito).toHaveAttribute("aria-pressed", String(!estavaMarcado));

  await page.reload();
  const depois = page.getByRole("button", { name: "Arrumar a cama" });
  await expect(depois).toHaveAttribute("aria-pressed", String(!estavaMarcado));

  // Devolve o banco ao estado original.
  const salvoDeNovo = foiSalvo(page);
  await depois.click();
  await salvoDeNovo;
  await expect(depois).toHaveAttribute("aria-pressed", String(estavaMarcado));
});

test("o anel acompanha a contagem", async ({ page }) => {
  await entrar(page);
  // Treino e água se marcam sozinhos em Corpo: aparecem como link, com "feito" ou "abrir".
  const lista = page.getByRole("region", { name: /Hábitos de hoje/ });
  const botoes = lista.locator("button[aria-pressed]");
  const autos = lista.getByRole("link");
  const marcados =
    (await lista.locator('button[aria-pressed="true"]').count()) +
    (await autos.filter({ hasText: "feito" }).count());
  const total = (await botoes.count()) + (await autos.count());
  await expect(page.getByLabel(`${marcados} de ${total}`)).toBeVisible();
});
