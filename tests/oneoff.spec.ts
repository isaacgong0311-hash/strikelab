import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PROMPTS, ROUNDS, twist } from "../src/lib/oneoff/prompts";

// Players are tabs of one browser. With Supabase keys (a developer's machine)
// messages go over the real relay; without them (CI) they go between tabs.
const ready = (page: Page) => expect(page.locator("html")).toHaveAttribute("data-client-ready", "true");

async function sitDown(page: Page, url: string, name: string, width: number) {
  await page.setViewportSize({ width, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  await ready(page);
  await page.getByLabel("Your name").fill(name);
}
const clean = async (page: Page) => {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
};
/** Whichever prompt came up, read it off the screen and find it. */
async function promptOn(page: Page) {
  const label = await page.getByRole("textbox", { name: /^Make \d+\./ }).getAttribute("aria-label");
  const found = PROMPTS.find((p) => label === `Make ${p.target}.${twist(p) ? ` ${twist(p)}.` : ""} Your answer`);
  expect(found, `prompt for "${label}"`).toBeTruthy();
  return found!;
}

test("three friends play a whole game from a link", async ({ page: isaac, context }, info) => {
  test.setTimeout(90_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const shot = (page: Page, name: string) => page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });

  await sitDown(isaac, "/oneoff", "", 1280);
  await shot(isaac, "0-start");
  await isaac.getByRole("button", { name: "Start a room" }).click();
  await expect(isaac.getByText("Type a name your friends will know.")).toBeVisible();
  await clean(isaac);
  await isaac.getByLabel("Your name").fill("Isaac");
  await isaac.getByRole("button", { name: "Start a room" }).click();
  await expect(isaac.getByRole("button", { name: "Waiting for one more player" })).toBeDisabled();
  await isaac.getByRole("button", { name: "Send the invite link" }).click();
  await expect(isaac.getByText("Copied. Paste it in your group chat.")).toBeVisible();
  const link = /https?:\S+/.exec(await isaac.evaluate(() => navigator.clipboard.readText()))![0];
  expect(link).toMatch(/\/oneoff\?room=[A-Z]{5}$/);

  const anna = await context.newPage();
  await sitDown(anna, link, "Anna", 375);
  await shot(anna, "1-invited");
  await clean(anna);
  await anna.getByRole("button", { name: "Join the room" }).click();
  await expect(anna.getByText("Isaac starts the game when everyone's in.")).toBeVisible();
  // Ben types the code instead of using the link.
  const ben = await context.newPage();
  await sitDown(ben, "/oneoff", "Ben", 375);
  await ben.getByLabel(/Room code/).fill(link.slice(-5).toLowerCase());
  await ben.getByRole("button", { name: "Join the room" }).click();
  await expect(isaac.getByRole("heading", { name: "3 in the room" })).toBeVisible();

  // The warm-up says what idea you had, using only the keys on the page.
  for (const k of ["7", "times", "2"]) await ben.getByRole("button", { name: k, exact: true }).click();
  await ben.getByRole("button", { name: "Try it" }).click();
  await expect(ben.getByText("That works. Your idea: multiplying.")).toBeVisible();
  await shot(ben, "2-lobby");
  await clean(ben);

  await isaac.getByRole("button", { name: "Start the game" }).click();
  for (let round = 1; round <= ROUNDS; round++) {
    for (const p of [isaac, anna, ben]) await expect(p.getByText(`Round ${round} of ${ROUNDS}`)).toBeVisible();
    const prompt = await promptOn(anna);
    await expect(anna.getByRole("textbox")).toBeFocused();
    await expect(anna.getByRole("button", { name: "Lock it in" })).toBeInViewport({ ratio: 1 });
    if (round === 1) {
      await anna.getByRole("textbox").fill("1+1");
      await anna.getByRole("button", { name: "Lock it in" }).click();
      await expect(anna.getByText(`That makes 2, not ${prompt.target}.`)).toBeVisible();
      await clean(anna);
    }
    if (round <= 2 || round === 4) await shot(anna, `3-round-${round}`);

    // Isaac and Anna have the same idea; Ben has one of his own.
    await anna.getByRole("textbox").fill(prompt.proof[0]);
    await anna.getByRole("textbox").press("Enter");
    await expect(anna.getByText(/^Locked in\. Waiting for Isaac and Ben\./)).toBeVisible();
    await expect(isaac.getByRole("listitem").filter({ hasText: "Anna, locked in" })).toBeVisible();
    await isaac.getByRole("textbox").fill(prompt.proof[0]);
    await isaac.getByRole("textbox").press("Enter");
    await ben.getByRole("textbox").fill(prompt.proof[1]);
    await ben.getByRole("button", { name: "Lock it in" }).click();

    await expect(ben.getByRole("heading", { name: "Nobody else thought of that" })).toBeFocused();
    await expect(anna.getByRole("heading", { name: "2 of you had the same idea" })).toBeVisible();
    await expect(isaac.getByRole("row", { name: /Ben/ })).toContainText(String(100 * round));
    await expect(isaac.getByRole("row", { name: /Isaac \(you\)/ })).toContainText(String(50 * round));
    if (round === 1) { await shot(ben, "4-reveal"); await shot(isaac, "4-reveal-wide"); await clean(ben); }
    if (round === 2) {
      // A refresh on the host's page doesn't lose the room.
      await isaac.reload();
      await expect(isaac.getByRole("heading", { name: "2 of you had the same idea" })).toBeVisible();
    }
    await isaac.getByRole("button", { name: round === ROUNDS ? "See who won" : "Next round" }).click();
  }
  for (const p of [isaac, anna, ben]) await expect(p.getByRole("heading", { name: "Ben wins" })).toBeVisible();
  await expect(anna.getByRole("row", { name: /Ben/ })).toContainText("500");
  await shot(anna, "5-done");
  await clean(anna);

  await isaac.getByRole("button", { name: "Play again" }).click();
  await expect(ben.getByText(`Round 1 of ${ROUNDS}`)).toBeVisible();
});

test("a room with no host says so", async ({ page }) => {
  await sitDown(page, "/oneoff?room=ZZZZZ", "Anna", 375);
  await page.getByRole("button", { name: "Join the room" }).click();
  await expect(page.getByText("No answer from this room yet.")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(page.getByRole("button", { name: "Start a room" })).toBeVisible();
});
