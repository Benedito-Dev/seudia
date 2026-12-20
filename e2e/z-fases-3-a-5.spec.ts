import { expect, test, type Page } from "@playwright/test";

// Roda por último (o nome começa com z): fecha o dia, e depois disso os outros testes não conseguem marcar.
// Muda dados de verdade (fecha o dia, cria blocos). Use só com um banco descartável:
//   E2E_DESTRUTIVO=1 E2E_DATABASE_URL=... E2E_APP_USER_ID=... npm run test:e2e
test.skip(
  !process.env.E2E_DATABASE_URL || !process.env.E2E_DESTRUTIVO,
  "Precisa de banco descartável (E2E_DESTRUTIVO=1).",
);
test.describe.configure({ mode: "serial" });

async function entrar(page: Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill("teste@seudia.app");
  await page.getByLabel("Senha").fill("senha-de-teste");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("Rotina: mostra o dia e cria um bloco sem conflito", async ({ page }) => {
  await entrar(page);
  await page.getByRole("link", { name: "Rotina" }).click();
  await expect(page.getByRole("heading", { name: "Rotina", level: 1 })).toBeVisible();
  await expect(page.getByText("Fechar o dia").first()).toBeVisible();

  await page.getByRole("link", { name: "+ Novo bloco" }).click();
  const botao = page.getByRole("button", { name: "Dê um nome ao bloco" });
  await expect(botao).toBeDisabled();

  await page.getByLabel("NOME").fill("Leitura");
  // 21:00 livre, todos os dias úteis marcados: pode criar.
  await expect(page.getByRole("button", { name: "Criar bloco" })).toBeEnabled();

  // Empurra o bloco para cima da Faculdade (19:00–20:00): precisa avisar.
  for (let i = 0; i < 6; i++)
    await page.getByRole("button", { name: "Começar 15 minutos antes" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Conflita com Faculdade" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajuste o horário" })).toBeDisabled();

  await page.getByRole("button", { name: /^Mover pra/ }).click();
  await expect(page.getByRole("button", { name: "Criar bloco" })).toBeEnabled();
  await page.getByRole("button", { name: "Criar bloco" }).click();
  await expect(page.getByRole("heading", { name: "Bloco criado" })).toBeVisible();

  await page.getByRole("link", { name: "Ver na Rotina" }).click();
  await expect(page.getByText("Leitura").first()).toBeVisible();
});

test("Corpo: série completa e meta de água marcam os hábitos sozinhos", async ({
  page,
}) => {
  await entrar(page);
  await page.goto("/corpo");

  const exercicios = page
    .locator("button[aria-pressed]")
    .filter({ hasText: /\d+(x| min)/ });
  const n = await exercicios.count();
  expect(n).toBeGreaterThanOrEqual(4);
  for (let i = 0; i < n; i++) {
    const item = exercicios.nth(i);
    if ((await item.getAttribute("aria-pressed")) !== "true") {
      await item.click();
      await expect(item).toHaveAttribute("aria-pressed", "true");
    }
  }
  await expect(page.getByText("SÉRIE COMPLETA · TREINO MARCADO")).toBeVisible();

  for (let copos = 1; copos <= 6; copos++) {
    await page.getByRole("button", { name: "+ 1 copo" }).click();
    await expect(page.getByText(new RegExp(`^${copos} de 6 copos`))).toBeVisible();
  }

  // Espera os envios terminarem antes de recarregar (o toque aparece na hora, o salvamento leva um instante).
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByText("SÉRIE COMPLETA · TREINO MARCADO")).toBeVisible();
  await expect(page.getByText(/^6 de 6 copos/)).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("link", { name: /^Treino.*feito/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Beber.*feito/ })).toBeVisible();
});

test("Corpo: registrar refeição", async ({ page }) => {
  await entrar(page);
  await page.goto("/corpo");
  await page.getByRole("button", { name: /Almoço/ }).click();
  await page.getByRole("textbox").fill("arroz, feijão e frango");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("arroz, feijão e frango")).toBeVisible();
});

test("Registro: nota e treino extra", async ({ page }) => {
  await entrar(page);
  await page.goto("/registro");
  await page.getByRole("button", { name: /Nota/ }).click();
  await page.getByLabel("Nota").fill("terminei a tela de ajustes");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("heading", { name: "Registrado" })).toBeVisible();
  await page.getByRole("button", { name: "Registrar outro" }).click();
  await page.getByRole("button", { name: /Treino extra/ }).click();
  await page.getByRole("button", { name: "Corrida" }).click();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Corrida · 30 min")).toBeVisible();
});

test("Ajustes: salvar parceiro e horário de fechar", async ({ page }) => {
  await entrar(page);
  await page.goto("/ajustes");
  await page.getByLabel("Nome do parceiro").fill("Ana");
  await page.getByLabel("WhatsApp com DDD").fill("(85) 99999-1234");
  await page.getByRole("button", { name: "23:00" }).click();
  await expect(page.getByRole("button", { name: "23:00" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("switch", { name: "Enviar relatório ao fechar o dia" }).focus();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByLabel("Nome do parceiro")).toHaveValue("Ana");
  await expect(page.getByLabel("WhatsApp com DDD")).toHaveValue("85999991234");
  await expect(page.getByRole("button", { name: "23:00" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("Trilha: trocar o próximo destrave", async ({ page }) => {
  await entrar(page);
  await page.getByRole("link", { name: "Trilha" }).click();
  await expect(page.getByText(/PRÓXIMO DESTRAVE/)).toBeVisible();
  await page.getByRole("link", { name: /Meditar/ }).click();
  await page.getByRole("button", { name: "Definir como próximo destrave" }).click();
  await expect(page.getByText("É o seu próximo destrave")).toBeVisible();
  await page.goto("/trilha");
  await expect(page.locator("a", { hasText: /Ler 10 páginas/ }).first()).toContainText(
    "na fila",
  );
});

test("Fechar o dia: fecha, mostra o relatório e trava a marcação", async ({ page }) => {
  await entrar(page);
  await page.goto("/fechar");
  await expect(page.getByRole("button", { name: /Fechar o dia/ })).toBeVisible();
  await page.getByRole("button", { name: "Marcar feito" }).first().click();
  await expect(page.getByText(/FALTOU/)).toHaveCount(0);

  await page.getByLabel(/DONE-LIST/).fill("terminei a tela\nestudei 1h");
  await page.getByRole("button", { name: /^Fechar o dia/ }).click();
  await expect(page.getByRole("heading", { name: "Dia fechado" })).toBeVisible();
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/5585999991234\?text=/,
  );
  await expect(page.getByText(/Done-list: terminei a tela; estudei 1h/)).toBeVisible();

  // Hoje mostra "dia fechado" e não deixa marcar mais nada.
  await page.goto("/");
  await expect(page.getByText("dia fechado", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Arrumar a cama" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
});
