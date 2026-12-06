import { expect, test, type Page } from "@playwright/test";

// The seeded fixture with all three weeks closed (SEASON_ENDED_E2E): /seasons
// keeps the final board up between seasons and stops counting down.
const fixture = Boolean(process.env.SEASON_ENDED_E2E);
const studentId = "11111111-1111-4111-8111-111111111111";

async function signInAsStudent(page: Page) {
  const session = {
    access_token: "student-token",
    refresh_token: "student-token-refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: studentId, aud: "authenticated", role: "authenticated", email: "student-token@example.test", app_metadata: {}, user_metadata: {} },
  };
  await page.context().addCookies([{
    name: "sb-127-auth-token",
    value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
    url: "http://localhost:3113",
  }]);
}

test.describe("an ended season", () => {
  test.skip(!fixture, "Run with SEASON_BOARD_E2E=1 SEASON_ENDED_E2E=1");

  test("shows the final leaderboard and no countdown or calendar", async ({ page }) => {
    await page.goto("/seasons");
    await expect(page.getByText("Season ended", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Season 1 final leaderboard" })).toBeVisible();
    await expect(page.getByRole("table", { name: "Season leaderboard by handle" })).toContainText("student_one");
    await expect(page.getByText("Next challenge opens in")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /to your calendar/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Create a free account", exact: true })).toBeVisible();
    // The recap and the sign-up are for signed-in players only.
    await expect(page.getByRole("heading", { name: "Your Season 1" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Tell me when/ })).toHaveCount(0);
  });

  test("a player sees their recap and can join and leave the Season 2 list", async ({ page }) => {
    await signInAsStudent(page);
    await page.goto("/seasons");

    await expect(page.getByRole("heading", { level: 2, name: "Your Season 1" })).toBeVisible();
    const totals = page.getByLabel("Your Season 1 totals");
    await expect(totals).toContainText("Challenges scored1 of 3");
    await expect(totals).toContainText("Season points72.5 / 240");
    await expect(totals).toContainText("Final rank#1 of 2");
    const weeks = page.getByRole("list", { name: "Week by week" }).getByRole("listitem");
    await expect(weeks).toHaveCount(3);
    await expect(weeks.nth(0)).toContainText("72.5 / 80");
    await expect(weeks.nth(1)).toContainText("Still being checked");
    await expect(weeks.nth(2)).toContainText("Not submitted");
    await expect(page.getByText(/can change your points and rank/)).toBeVisible();
    const recap = page.getByRole("region", { name: "Your Season 1" });
    await expect(recap.getByRole("link", { name: "See your record →" })).toHaveAttribute("href", "/record");

    const signup = page.getByRole("region", { name: "Season 2 is next" });
    await signup.getByRole("button", { name: "Tell me when Season 2 opens" }).click();
    await expect(signup.getByRole("status")).toContainText("You're on the list");

    // It sticks: the server reads the row back.
    await page.reload();
    await expect(signup.getByRole("status")).toContainText("You're on the list");
    await signup.getByRole("button", { name: "Take me off the list" }).click();
    await expect(signup.getByRole("button", { name: "Tell me when Season 2 opens" })).toBeVisible();
  });
});
