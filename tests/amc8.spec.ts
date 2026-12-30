import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const [path, width] of [["/", 1280], ["/", 375], ["/amc8", 375]] as const) {
  test(`a student turns a practice test into a plan at ${path}, ${width}px`, async ({ page, context }, info) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.clock.setFixedTime(new Date("2026-12-30T18:00:00Z"));
    await page.setViewportSize({ width, height: 760 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-client-ready", "true");
    await expect(page.getByRole("heading", { level: 1, name: "Where did your points go?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Problem 1 missed" })).toBeInViewport();
    const shot = async (name: string) => page.screenshot({ path: info.outputPath(`${name}-${width}.png`), fullPage: true });
    const clean = async () => {
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    };

    await page.getByRole("button", { name: "Next: what happened?" }).click();
    await expect(page.getByText("Tap at least one problem first.")).toBeVisible();
    for (const n of [4, 9, 17, 25]) await page.getByRole("button", { name: `Problem ${n} missed` }).click();
    await expect(page.getByText("21 right, 4 missed")).toBeVisible();
    await shot("1-mark");
    await clean();

    await page.getByRole("button", { name: "Next: what happened?" }).click();
    await expect(page.getByRole("heading", { name: "What happened on each one?" })).toBeFocused();
    await page.getByRole("group", { name: "Problem 4" }).getByRole("radio", { name: "Made a slip" }).check();
    await page.getByRole("group", { name: "Problem 9" }).getByRole("radio", { name: "Misread it" }).check();
    await page.getByRole("group", { name: "Problem 17" }).getByRole("radio", { name: "Didn't know how" }).check();
    await page.getByRole("button", { name: "Show my plan" }).click();
    await expect(page.getByText("Still to finish: #17, #25")).toBeVisible();
    await page.getByLabel("What was problem 17 about?").selectOption({ label: "Geometry" });
    await page.getByRole("group", { name: "Problem 25" }).getByRole("radio", { name: "Ran out of time" }).check();
    await shot("2-sort");
    await clean();

    await page.getByRole("button", { name: "Show my plan" }).click();
    await expect(page.getByRole("heading", { name: "21 out of 25" })).toBeFocused();
    await expect(page.getByText("You knew how to do 2 of the 4 you missed.")).toBeVisible();
    await page.getByLabel("Test day").selectOption({ label: "Mon, Jan 25" });
    await expect(page.getByRole("time").filter({ hasText: "Sun, Jan 24" })).toBeVisible();
    await shot("3-plan");
    await clean();

    await page.getByRole("button", { name: "Copy my plan" }).click();
    await expect(page.getByText("Copied.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("2 of my 4 misses");

    // Coming back later doesn't mean tapping it all in again.
    await page.reload();
    await expect(page.getByText("21 right, 4 missed")).toBeVisible();
  });
}
