import { chromium } from "playwright-core";
export async function checkBrowser(base, username, password) {
  const browser = await chromium.launch({
    channel: process.env.PLACES_BROWSER || "msedge",
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (error) => console.error("Browser error", error.message));
    await page.route("**/*", (route) =>
      route.request().url().startsWith(base) ? route.continue() : route.abort(),
    );
    await page.goto(base + "/admin/login");
    await page.locator('[name="username"]').fill(username);
    await page.locator('[name="password"]').fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(base + "/admin/places");
    await page.goto(base + "/places");
    await page.getByRole("link", { name: "Add destination" }).click();
    await page.getByLabel("Name *", { exact: true }).fill("Browser destination");
    await page.getByLabel("Short description").fill("Read only guide");
    await page.getByText("Next", { exact: true }).click();
    await page.getByRole("button", { name: "Mountains", exact: true }).click();
    await page.getByLabel("Country", { exact: true }).fill("Example");
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await page.getByRole("heading", { name: "Browser destination" }).waitFor();
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await page.waitForURL(/\/admin\/places\/\w+\/edit/);
    await page.goto(base + "/places");
    await page.getByLabel("Search destinations").fill("browser");
    await page.getByText("1 place", { exact: true }).waitFor();
    await page.getByRole("link", { name: "Explore Browser destination" }).click();
    await page.getByRole("heading", { name: "Browser destination" }).waitFor();
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      throw Error("Mobile horizontal overflow");
    await page.getByRole("link", { name: "Edit Browser destination" }).click();
    await page.getByLabel("Name *", { exact: true }).fill("Updated destination");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText(/Saved .*published/).waitFor();
    await page.goto(base + "/places");
    await page.getByRole("link", { name: "Edit Updated destination" }).waitFor();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete Updated destination" }).click();
    await page.getByText("Updated destination moved to Trash.").waitFor();
    await page.getByRole("link", { name: "Explore Updated destination" }).waitFor({ state: "detached" });
    await page.context().clearCookies();
    await page.goto(base + "/places");
    if (await page.getByRole("link", { name: "Add destination" }).count())
      throw Error("Unexpected guest admin controls");
    console.log("Travista mobile create, edit, delete and guest view passed");
  } finally {
    await browser.close();
  }
}
