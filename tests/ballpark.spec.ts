import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { dayNumberFor, questionsFor } from "../src/lib/ballpark/questions";

const ready = (page: Page) => expect(page.locator("html")).toHaveAttribute("data-client-ready", "true");

async function answer(page: Page, guess: number, bet: RegExp) {
  await page.getByLabel("Your best guess").fill(String(guess));
  await page.getByRole("button", { name: bet }).click();
}

for (const width of [375, 1280]) {
  test(`a visitor plays the whole daily game from the homepage at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 760 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await ready(page);
    const day = await page.evaluate(() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    });
    const qs = questionsFor(dayNumberFor(day));
    await expect(page.getByRole("heading", { name: qs[0].prompt })).toBeInViewport();
    await page.screenshot({ path: info.outputPath(`home-${width}.png`), fullPage: true });

    // A bet with nothing typed asks for a number instead of spending the question.
    await page.getByRole("button", { name: /Within 5%/ }).click();
    await expect(page.getByText("Type a number above zero first.")).toBeVisible();

    await answer(page, qs[0].answer, /Within 5%/);
    await expect(page.getByText("+100 points.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Next question" })).toBeFocused();
    await page.screenshot({ path: info.outputPath(`reveal-${width}.png`) });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Leaving halfway doesn't lose the round.
    await page.reload();
    await expect(page.getByRole("heading", { name: qs[1].prompt })).toBeVisible();
    await answer(page, qs[1].answer * 1.15, /Within 20%/);
    await page.getByRole("button", { name: "Next question" }).click();
    await answer(page, qs[2].answer * 3, /Within 50%/);
    await expect(page.getByText("No points.")).toBeVisible();
    for (const i of [3, 4]) {
      await page.getByRole("button", { name: "Next question" }).click();
      await answer(page, qs[i].answer, /Within 50%/);
    }
    await page.getByRole("button", { name: "See your score" }).click();
    await expect(page.getByRole("heading", { name: "220 out of 500" })).toBeFocused();
    await page.screenshot({ path: info.outputPath(`done-${width}.png`) });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("the share button copies a challenge a friend can open", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/play?d=1&beat=290");
  await ready(page);
  await expect(page.getByText("A friend scored 290. Beat it.")).toBeVisible();
  for (const q of questionsFor(1)) {
    await answer(page, q.answer, /Within 20%/);
    await page.getByRole("button", { name: /Next question|See your score/ }).click();
  }
  await expect(page.getByText("You beat your friend's 290 by 10.")).toBeVisible();
  await page.getByRole("button", { name: "Challenge a friend" }).click();
  await expect(page.getByText("Copied. Paste it in a chat.")).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Ballpark #1: 300/500");
  expect(text).toContain("https://strikelab.dev/play?d=1&beat=300");
});

test("the share card renders", async ({ request }) => {
  const res = await request.get("/api/og/ballpark?beat=290");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
});
