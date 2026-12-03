import { expect, test } from "@playwright/test";

/**
 * The passenger's tap must reach the driver's phone. Two browser contexts
 * share nothing (no cookies, no localStorage), just like two real phones,
 * so this only passes if the status goes through our server.
 */

test("the driver sees the passenger's status from another phone", async ({ browser }) => {
  // A fresh 10-character trip id each run ("share" + 5 digits), so old test data can't make it pass.
  const id = `share${String(Date.now()).slice(-5)}`;
  const trip = `id=${id}&flight=FI615&type=international&luggage=checked&door=4`;

  const driverPhone = await browser.newContext();
  const passengerPhone = await browser.newContext();
  const driver = await driverPhone.newPage();
  const passenger = await passengerPhone.newPage();

  await driver.goto(`/trip?${trip}`);
  await expect(driver.getByText("Current milestone")).toBeVisible();
  await expect(driver.getByText("In air", { exact: true }).first()).toBeVisible();

  await passenger.goto(`/trip/passenger?${trip}`);
  await passenger.getByRole("button", { name: /At baggage claim/ }).click();
  await expect(passenger.getByText("Your driver can see it.")).toBeVisible();

  // The driver's page checks every 15 seconds.
  await expect(driver.getByText("Get ready · At baggage claim")).toBeVisible({ timeout: 20_000 });

  // And the other way: the passenger sees that the driver has left.
  await driver.getByRole("button", { name: "I'm on my way" }).click();
  await expect(driver.getByRole("button", { name: "I'm at the airport" })).toBeVisible();
  await expect(passenger.getByText("Your driver is on the way").last()).toBeVisible({ timeout: 20_000 });
  await driver.getByRole("button", { name: "I'm at the airport" }).click();
  await expect(passenger.getByText("Your driver is at the airport").last()).toBeVisible({ timeout: 20_000 });

  await driverPhone.close();
  await passengerPhone.close();
});
