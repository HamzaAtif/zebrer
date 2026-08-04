import { expect, test } from "@playwright/test";

test("browse, choose a variant, and persist the local bag", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Wear Your Story/i })).toBeVisible();
  await page.goto("/products/midnight-drop-shoulder");
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.locator("button:visible").filter({ hasText: "Add to bag" }).first().click();
  await expect(page.getByText(/added to your bag/i)).toBeVisible();
  await page.getByRole("button", { name: "Open cart with 1 item" }).click();
  const bag = page.getByRole("dialog");
  await expect(bag.getByRole("heading", { name: /Bag \(1 item\)/ })).toBeVisible();
  await bag.getByRole("button", { name: "Increase quantity for Midnight Drop Shoulder" }).click();
  await expect(bag.getByRole("heading", { name: /Bag \(2 items\)/ })).toBeVisible();
  await bag.getByRole("button", { name: "Decrease quantity for Midnight Drop Shoulder" }).click();
  await bag.getByRole("link", { name: "View and edit bag" }).click();
  await expect(page.getByRole("heading", { name: "Midnight Drop Shoulder" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Midnight Drop Shoulder" })).toBeVisible();
});

test("local verified customer records COD before WhatsApp", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("customer@example.com");
  await page.getByLabel("Password").fill("development-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto("/products/sand-structure-overshirt");
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.locator("button:visible").filter({ hasText: "Add to bag" }).first().click();
  await page.goto("/checkout");
  await page.getByLabel("Full name").fill("Ahsan Khan");
  await page.getByRole("textbox", { name: "Mobile number", exact: true }).fill("03261154801");
  await page.getByLabel("Province / region").selectOption("Sindh");
  await page.getByLabel("City").fill("Karachi");
  await page.getByLabel("Complete delivery address").fill("House 12, Street 4, Karachi");
  await page.route("https://wa.me/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<h1>WhatsApp handoff</h1>" }));
  await page.getByRole("button", { name: "Place order & open WhatsApp" }).click();
  await expect(page).toHaveURL(/wa\.me\/923261154801\?text=/);
  const message = new URL(page.url()).searchParams.get("text") || "";
  expect(message).toContain("Hi Zebrer team!");
  expect(message).toContain("Sand Structure Overshirt");
  expect(message).toContain("House 12, Street 4, Karachi");
});

test("admin API remains gated and local demo is visibly isolated", async ({ page }) => {
  const response = await page.request.get("/api/admin/orders");
  expect(response.status()).toBe(403);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Administrator access required." })).toBeVisible();
  await page.getByRole("button", { name: "Enter isolated local admin demo" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.getByRole("button", { name: "campaigns", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Campaigns", exact: true, level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Save campaign", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "campaigns saved" })).toBeVisible();
});
