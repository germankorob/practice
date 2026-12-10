import { test, expect } from "@playwright/test";

test("grading a due card removes it from the queue", async ({ page }) => {
  await page.goto("/");

  const cards = page.locator("[data-testid='queue-card']");
  await expect(cards.first()).toBeVisible();

  const firstId = await cards.first().getAttribute("data-id");
  const before = await cards.count();

  await page.locator("[data-testid='queue-card']").first()
    .locator("[data-testid='grade-good']")
    .click();

  // The graded card is rescheduled into the future, so it leaves today's queue.
  await expect(
    page.locator(`[data-testid='queue-card'][data-id='${firstId}']`),
  ).toHaveCount(0);

  const after = await page.locator("[data-testid='queue-card']").count();
  expect(after).toBeLessThan(before);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a graded card fades out calmly instead of vanishing", async ({
    page,
  }) => {
    await page.goto("/");

    const first = page.locator("[data-testid='queue-card']").first();
    await expect(first).toBeVisible();
    const id = await first.getAttribute("data-id");
    const card = page.locator(`[data-testid='queue-card'][data-id='${id}']`);

    await card.locator("[data-testid='grade-good']").click();

    // Без движения, но с понятным откликом: штамп на месте, карточка не
    // уезжает, а спокойно гаснет (раньше анимации выключались целиком).
    await expect(card).toHaveClass(/graded/);
    await expect(card).toHaveCSS("animation-name", "calm-out");
    await expect(card).toHaveCSS("transform", "none");
    await expect(card).toHaveCount(0);
  });
});
