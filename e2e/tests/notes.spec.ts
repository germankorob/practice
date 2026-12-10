import { test, expect } from "@playwright/test";

test("a created note appears in the list", async ({ page }) => {
  await page.goto("/");

  const title = `E2E note ${Date.now()}`;
  await page.fill("#note-form input[name='title']", title);
  await page.fill("#note-form input[name='tags']", "e2e, demo");
  await page.click("#note-form button[type='submit']");

  await expect(
    page.locator("[data-testid='note']", { hasText: title }),
  ).toBeVisible();
});

test("clicking a tag shows only notes with that tag", async ({ page }) => {
  await page.goto("/");

  const stamp = Date.now();
  const tagged = `E2E tagged ${stamp}`;
  const other = `E2E other ${stamp}`;
  const tag = `t${stamp}`;
  for (const [title, tags] of [
    [tagged, tag],
    [other, "misc"],
  ]) {
    await page.fill("#note-form input[name='title']", title);
    await page.fill("#note-form input[name='tags']", tags);
    await page.click("#note-form button[type='submit']");
    await expect(
      page.locator("[data-testid='note']", { hasText: title }),
    ).toBeVisible();
  }

  await page
    .locator("[data-testid='note']", { hasText: tagged })
    .getByRole("button", { name: `Показать заметки с тегом ${tag}` })
    .click();

  await expect(page.locator("#tag-filter")).toBeVisible();
  await expect(
    page.locator("[data-testid='note']", { hasText: tagged }),
  ).toBeVisible();
  await expect(
    page.locator("[data-testid='note']", { hasText: other }),
  ).toHaveCount(0);

  await page.click("#tag-filter-reset");
  await expect(
    page.locator("[data-testid='note']", { hasText: other }),
  ).toBeVisible();
});
