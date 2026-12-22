async function checkWidths(page, label, controls) {
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    const problem = await page.evaluate(async (selector) => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (document.documentElement.scrollWidth > innerWidth + 1)
        return "page overflow " + document.documentElement.scrollWidth;
      const elements = [...document.querySelectorAll(selector)].filter(
        (el) => el.getClientRects().length,
      );
      if (!elements.length) return "no controls";
      for (const el of elements) {
        const bounds = el.getBoundingClientRect();
        if (bounds.left < -1 || bounds.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2)
          return "clipped control " + el.textContent?.slice(0, 40);
      }
      return "";
    }, controls);
    if (problem) throw Error(label + " at " + width + "px: " + problem);
  }
  await page.setViewportSize({ width: 390, height: 844 });
}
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

    const jpeg = Buffer.from(await (await page.request.get(base + "/images/travel-hero.jpg")).body());
    for (const host of ["thumb.wikimedia.org", "images.unsplash.com"]) {
      await page.route("https://" + host + "/**", (route) =>
        route.fulfill({ contentType: "image/jpeg", body: jpeg }),
      );
    }
    async function verifyPhoto(selector) {
      const img = page.locator(selector).first();
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(async (image) => {
        await image.decode();
        if (!image.naturalWidth || !image.getBoundingClientRect().height) throw Error("Invisible image");
      });
    }
    await page.goto(base + "/admin/login");
    await page.locator('[name="username"]').fill(username);
    await page.locator('[name="password"]').fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(base + "/admin/places");
    await page.goto(base + "/places");
    await page.getByRole("link", { name: "Add destination" }).click();
    await page.getByLabel("Name *", { exact: true }).fill("Browser destination");

    await page.route("**/api/admin/places/suggestions?*", (route) =>
      route.fulfill({
        json: {
          articles: [
            {
              text: "Read only guide",
              source: { name: "Wikipedia contributors", url: "https://en.wikipedia.org/?curid=123" },
            },
          ],
          photos: [
            {
              photo: {
                title: "Beach",
                url: "https://images.unsplash.com/beach",
                source: "Unsplash",
                attribution: "Photo artist",
                creditUrl: "https://unsplash.com/@artist?utm_source=wandertrek",
                kind: "External",
              },
              source: { name: "Photo artist", url: "https://unsplash.com/photos/test" },
              download: "https://api.unsplash.com/photos/test/download",
            },
            {
              photo: {
                title: "Test photo",
                url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/example.jpg",
                attribution: "Test author",
                source: "Wikimedia Commons",
                kind: "External",
              },
              source: {
                name: "Test credit",
                url: "https://commons.wikimedia.org/wiki/File:Example.jpg",
              },
              license: "CC BY 4.0",
              licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
            },
          ],
        },
      }),
    );
    await page.getByRole("button", { name: "Find description & photos" }).click();
    await page.getByRole("button", { name: "Use description" }).click();
    await page.getByRole("button", { name: "Use cover Test photo" }).click();

    let tracked = 0;
    await page.route("**/api/admin/places/unsplash-selection", (route) => {
      tracked++;
      return route.fulfill({ json: { ok: true } });
    });
    await page.getByRole("button", { name: "Unsplash", exact: true }).click();
    const add = page.getByRole("button", { name: "Add to gallery Beach" });
    await add.click();
    await page.getByText("Added to gallery.", { exact: true }).waitFor();
    if (!(await add.isDisabled()) || tracked !== 1) throw Error("Duplicate gallery or tracking error");
    await verifyPhoto("figure img");
    await page.getByRole("checkbox", { name: /Find YouTube/ }).waitFor();
    await checkWidths(page, "Quick entry", ".editor-buttons button");
    await page.getByRole("button", { name: "Advanced", exact: true }).click();
    await page.getByText("Next", { exact: true }).click();
    await page.getByLabel("Latitude", { exact: true }).waitFor();
    await checkWidths(page, "Advanced editor", ".editor-buttons button");
    await page.getByRole("button", { name: "Quick entry" }).click();
    await page.getByRole("button", { name: "Mountains", exact: true }).click();
    await page.getByLabel("Country", { exact: true }).fill("Example");
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await page.getByRole("heading", { name: "Browser destination" }).waitFor();
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await page.waitForURL(/\/admin\/places\/\w+\/edit/);
    const saved = await page.evaluate(async () =>
      (await fetch("/api/admin/places/" + location.pathname.split("/")[3])).json(),
    );
    if (
      saved.coverImage?.attribution !== "Test author" ||
      saved.shortDescription !== "Read only guide" ||
      saved.gallery?.[0]?.creditUrl !== "https://unsplash.com/@artist?utm_source=wandertrek" ||
      saved.informationSources?.length !== 5
    )
      throw Error("Missing imported details or sources");
    await page.goto(base + "/places");
    await page.getByLabel("Search destinations").fill("browser");
    await page.getByText("1 place", { exact: true }).waitFor();
    await verifyPhoto("article img[src*=wikimedia]");
    await checkWidths(page, "Explorer", "#results article a");
    await page.getByRole("link", { name: "Explore Browser destination" }).click();
    await verifyPhoto("#overview img");
    await checkWidths(page, "Guide", "#overview a");
    await verifyPhoto("img[src*=unsplash]");
    await page.getByRole("heading", { name: "Browser destination" }).waitFor();
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      throw Error("Mobile horizontal overflow");
    await page.getByRole("link", { name: "Edit Browser destination" }).click();
    await page.getByLabel("Name *", { exact: true }).fill("Updated destination");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText(/Saved .*published/).waitFor();
    await page.goto(base + "/places");
    await page.getByRole("link", { name: "Edit Updated destination" }).waitFor();
    await page.goto(base + "/admin/places");
    await page.locator(".destination-actions").first().waitFor();
    await checkWidths(page, "Admin list", ".destination-actions button, .destination-actions a");
    console.log("Explorer, guide, both editors and admin list fit six viewport sizes");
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
