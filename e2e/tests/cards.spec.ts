import { test, expect } from "@playwright/test";

test("a card made from a note is queued with its answer hidden", async ({
  page,
}) => {
  await page.goto("/");

  const title = `E2E card note ${Date.now()}`;
  await page.fill("#note-form input[name='title']", title);
  await page.click("#note-form button[type='submit']");

  const note = page.locator("[data-testid='note']", { hasText: title });
  await expect(note).toBeVisible();

  const front = `E2E question ${Date.now()}`;
  await note.locator("[data-testid='add-card']").click();
  await note.locator("input[name='front']").fill(front);
  await note.locator("input[name='back']").fill("E2E answer");
  await note.locator("[data-testid='card-form'] button[type='submit']").click();

  // Новая карточка сразу попадает в очередь, а ответ скрыт, пока не попросишь.
  const card = page.locator("[data-testid='queue-card']", { hasText: front });
  await expect(card).toBeVisible();
  await expect(card.locator(".back")).toBeHidden();

  await card.getByText("Показать ответ").click();
  await expect(card.locator(".back")).toBeVisible();
});
