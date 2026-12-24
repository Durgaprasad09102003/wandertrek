import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3247",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(16000);
  for (const path of ["/tools", "/tools/temperature-converter"]) {
    await p.goto(path);
    await p.waitForURL("**/login");
  }
  await p.goto("/dashboard");
  assert.equal(await p.locator('a[href="/tools"]').count(), 0);
  console.log("PASS guest redirects and navigation");
  if (!process.env.TREK_TEST_COOKIE)
    throw Error(
      "Run node scripts/trekkit-integration.mjs for the isolated test account",
    );
  await p
    .context()
    .addCookies([
      {
        name: "authToken",
        value: process.env.TREK_TEST_COOKIE,
        url: process.env.TEST_URL,
      },
    ]);
  await p.goto("/tools");
  await p.locator("article a").first().waitFor();
  const links = await p
    .locator("article a")
    .evaluateAll((ns) =>
      Array.from(new Set(ns.map((n) => n.getAttribute("href")))),
    );
  assert.equal(links.length, 25);
  for (const link of links) {
    await p.goto(link);
    await p.locator("#tk-body > *").first().waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      link + " overflows",
    );
    if (link.endsWith("temperature-converter")) {
      await p.getByLabel("Value", { exact: true }).fill("0");
      await p.getByText("32 Fahrenheit", { exact: true }).waitFor();
      await p.getByLabel("Value", { exact: true }).fill("-300");
      await p
        .locator("#tk-body")
        .getByText(/absolute zero/)
        .waitFor();
    }
    if (link.endsWith("packing-checklist")) {
      await p.getByLabel("Weather").selectOption("Rainy");
      await p.getByRole("button", { name: "Generate checklist" }).click();
      await p
        .locator("#tk-body")
        .getByText(/Raincoat/)
        .waitFor();
      await p.getByText("Saved to account").waitFor();
      await p.reload();
      await p
        .locator("#tk-body")
        .getByText(/Raincoat/)
        .waitFor();
    }
    if (link.endsWith("pdf-qr-toolkit")) {
      await p.locator("textarea").fill("test");
      await p.getByText("Generate QR").click();
      await p.getByLabel("QR preview").waitFor();
    }
    if (link.endsWith("/fuel-calculator")) {
      await p.getByLabel("Distance", { exact: true }).fill("100");
      await p.getByLabel("km / litre").fill("20");
      await p.getByLabel("Price per litre").fill("100");
      await p.getByText("500", { exact: true }).first().waitFor();
    }
    if (link.endsWith("/trip-budget-calculator")) {
      await p.getByLabel("Custom expense").fill("Parking");
      await p.getByLabel("Cost", { exact: true }).fill("125");
      await p.getByText("Save extra").click();
      await p
        .locator(".tk-result")
        .getByText("125", { exact: true })
        .first()
        .waitFor();
      const file = p.waitForEvent("download");
      await p.getByRole("button", { name: "PDF", exact: true }).click();
      assert.equal((await file).suggestedFilename(), "TrekKit.pdf");
    }
    if (link.endsWith("/expense-splitter")) {
      await p.getByLabel(/Participants,/).fill("A,B,C");
      await p.getByLabel("Bill amount").fill("100");
      await p.getByText("Add expense").click();
      await p.getByText(/33.34/).first().waitFor();
    }
    if (link.endsWith("/sunrise-sunset")) {
      await p.getByLabel(/City or latitude/).fill("17.4,78.5");
      await p.getByRole("button", { name: "Explore" }).click();
      await p.getByText("Solar noon").waitFor();
    }
    if (link.endsWith("/route-calculator") && process.env.TREK_LIVE) {
      await p.getByLabel(/Start city/).fill("49.41461,8.681495");
      await p
        .getByLabel("Destination", { exact: true })
        .fill("49.420318,8.687872");
      await p.getByText("Explore", { exact: true }).click();
      await p.getByText(/km · .*min/).waitFor();
      await p.locator(".leaflet-container").waitFor();
    }
    console.log("OK", link);
  }
  await p.goto("/tools/temperature-converter");
  await p.locator("#tk-body input").first().waitFor();

  await p.goto("/tools");
  await p.getByLabel("Toggle theme").click();
  await p.locator(".tk.dark").waitFor();
  await p.getByLabel("Search tools").fill("packing");
  await p.getByRole("heading", { name: "Search results" }).waitFor();
  assert.equal(await p.locator("article").count(), 1);
  console.log("PASS search and theme");
  await p.request.post("/api/auth/logout");
  await p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await p.waitForURL("**/login");
  await p.goto("/tools/temperature-converter");
  await p.waitForURL("**/login");
  console.log("PASS logout and direct link");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
