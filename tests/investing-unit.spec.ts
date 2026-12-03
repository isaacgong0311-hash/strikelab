import { expect, test } from "@playwright/test";

test("the investing unit lists seven days, each with closed answer keys", async ({ page }) => {
  await page.goto("/investing-unit");
  await expect(page.getByRole("heading", { level: 1, name: /seven-day investing unit/i })).toBeVisible();
  for (let day = 1; day <= 7; day++) {
    await expect(page.locator(`#day-${day}`)).toBeVisible();
  }
  const keys = page.locator("#investing-unit details");
  expect(await keys.count()).toBeGreaterThanOrEqual(14);
  await expect(page.locator("#investing-unit details[open]")).toHaveCount(0);
});

test("printing opens every answer key and closes them afterwards", async ({ page }) => {
  await page.goto("/investing-unit");
  await expect(page.locator("html")).toHaveAttribute("data-client-ready", "true");
  const total = await page.locator("#investing-unit details").count();

  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page.locator("#investing-unit details[open]")).toHaveCount(total);

  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.locator("#investing-unit details[open]")).toHaveCount(0);
});

test("each activity link lands on the calculator's section", async ({ page }) => {
  await page.goto("/investing-unit");
  const href = await page.locator("#day-5").getByRole("link", { name: "Bond Price calculator" }).getAttribute("href");
  expect(href).toBe("/lesson/inv-7#why-bond-prices-move-opposite-rates");
  await page.goto(href!);
  await expect(page.locator("#why-bond-prices-move-opposite-rates")).toBeVisible();
  await expect(page.getByText("$922.78")).toBeVisible();
});
