import AxeBuilder from "@axe-core/playwright";
import { type Locator, type Page, expect, test } from "@playwright/test";

/**
 * The CMS from start to finish, with the keyboard only: sign in, add a
 * pickup point with a photo, see it as a driver and a passenger, edit it and
 * delete it. Each screen is also scanned with axe.
 */

const PASSWORD = "e2e-test-password"; // the same as in playwright.config.ts

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Could not reach the element with Tab.");
}

async function expectNoAxeProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test("a company manages a pickup point with the keyboard only", async ({ page, browser }) => {
  test.setTimeout(180_000);
  await page.goto("/admin");

  // A wrong password shows an error and moves focus to the field.
  const password = page.getByLabel("Password");
  await tabTo(page, password);
  await page.keyboard.type("not the password");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Wrong password.")).toBeVisible({ timeout: 30_000 });
  await expect(password).toBeFocused();
  await expectNoAxeProblems(page);

  await password.fill("");
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press("Enter");
  const add = page.getByRole("button", { name: "Add a pickup point" });
  await expect(add).toBeVisible({ timeout: 30_000 });
  await expectNoAxeProblems(page);

  // Saving an empty form shows the errors.
  await tabTo(page, add);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Add a pickup point" })).toBeFocused();
  await tabTo(page, page.getByRole("button", { name: "Save" }));
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Name")).toBeFocused();
  await expect(page.getByText("Enter a name.")).toBeVisible();
  await expectNoAxeProblems(page);

  // Fill it in. The photo needs a description.
  await page.keyboard.type("Blue Shuttle stop");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Car park P1, by the bus stops");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Turn left after the exit.");
  const png = await page.screenshot();
  await page.getByLabel("Photo (optional)").setInputFiles({ name: "stop.png", mimeType: "image/png", buffer: png });
  await expect(page.getByLabel("Describe the photo")).toBeVisible();
  const save = page.getByRole("button", { name: "Save" });
  await tabTo(page, save);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Describe the photo")).toBeFocused();
  await page.keyboard.type("A blue sign by the exit");
  await expectNoSidewaysScroll(page);
  await tabTo(page, save);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Blue Shuttle stop was saved.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("img", { name: "A blue sign by the exit" })).toBeVisible({ timeout: 30_000 });
  await expectNoAxeProblems(page);
  await expectNoSidewaysScroll(page);

  // A driver on another phone chooses it, and the passenger sees it.
  const phone = await browser.newContext();
  const driver = await phone.newPage();
  await driver.goto("/trip?id=cmstest001&flight=FI615");
  await driver.getByRole("radio", { name: "Blue Shuttle stop" }).click({ force: true, timeout: 30_000 });
  await expect(driver).toHaveURL(/point=[a-z0-9]{10}/, { timeout: 30_000 });
  await expect(driver.getByText("Turn left after the exit.")).toBeVisible();
  const passengerLink = driver.getByRole("link", { name: "Passenger view" });
  await driver.goto((await passengerLink.getAttribute("href"))!);
  await expect(driver.getByText("Turn left after the exit.")).toBeVisible({ timeout: 30_000 });
  await expect(driver.getByRole("img", { name: "A blue sign by the exit" })).toBeVisible({ timeout: 30_000 });
  await phone.close();

  // Edit.
  await tabTo(page, page.getByRole("button", { name: "Edit Blue Shuttle stop" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByLabel("Name"));
  await page.keyboard.press("End");
  await page.keyboard.type(" 2");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Blue Shuttle stop 2 was saved.")).toBeVisible({ timeout: 30_000 });

  // Delete: Escape keeps it and focus returns, then delete for real.
  const remove = page.getByRole("button", { name: "Delete Blue Shuttle stop 2" });
  await tabTo(page, remove);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoAxeProblems(page);
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("dialog").getByRole("button", { name: "Delete" }));
  await page.keyboard.press("Enter");
  await expect(page.getByText("Blue Shuttle stop 2 was deleted.")).toBeVisible({ timeout: 30_000 });

  // Sign out closes the CMS again.
  await tabTo(page, page.getByRole("button", { name: "Sign out" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible({ timeout: 30_000 });
});
