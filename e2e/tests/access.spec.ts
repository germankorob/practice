import { test, expect } from "@playwright/test";

// Здесь браузер без сохранённого токена: так приложение видит чужой человек.
test.use({ storageState: { cookies: [], origins: [] } });

test("without a token only the sign-in form is shown", async ({ page }) => {
  await page.goto("/");

  const form = page.locator("#token-form");
  await expect(form).toBeVisible();
  await expect(page.locator("#stats")).toBeHidden();
  await expect(page.locator("section.review")).toBeHidden();
  await expect(page.locator("section.notes")).toBeHidden();

  await form.getByLabel("Токен доступа").fill("wrong-token");
  await form.getByRole("button", { name: "Войти" }).click();
  await expect(page.locator("#token-hint")).toContainText("не подошёл");

  await form
    .getByLabel("Токен доступа")
    .fill(process.env.RECALL_ACCESS_TOKEN ?? "");
  await form.getByRole("button", { name: "Войти" }).click();
  await expect(form).toBeHidden();
  await expect(page.locator("section.review")).toBeVisible();
  await expect(page.locator("section.notes")).toBeVisible();
});

test("the public progress page opens without a token", async ({ page }) => {
  await page.goto("/progress.html");

  for (const name of ["cards_learned", "cards_total", "reviews_total"]) {
    await expect(page.locator(`[data-progress='${name}']`)).toHaveText(
      /^\d+$/,
    );
  }
});
