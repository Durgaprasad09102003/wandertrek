import assert from "node:assert/strict";

export async function checkNavigation(page, base) {
  await page.goto(base + "/");
  const open = page.getByRole("button", { name: "Open navigation" });
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  const desktop = page.getByRole("navigation", { name: "Main navigation" });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => window.innerWidth === document.documentElement.clientWidth);
    const overflowing = await page.evaluate(() =>
      [...document.querySelectorAll("header,section,footer,h1,h2,h3")]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName + " " + el.textContent.slice(0, 20)),
    );
    assert.deepEqual(overflowing, [], "Overflow at " + width + ": " + overflowing);
    if (width >= 1024) {
      await desktop.getByRole("link", { name: "Travista" }).waitFor();
      await drawer.waitFor({ state: "hidden" });
      assert.equal(await open.isVisible(), false);
      continue;
    }
    await open.click();
    await drawer.waitFor();
    for (const name of ["Home", "Travista", "About Us", "Login", "Join Us"]) {
      await drawer.getByRole("link", { name, exact: true }).waitFor();
    }
    assert.equal(await drawer.getByText("Settings").count(), 0);
    assert(await drawer.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    if (width === 768) continue;
    if (width === 320) await page.keyboard.press("Escape");
    else if (width === 390) await page.mouse.click(5, 150);
    else await drawer.getByRole("button", { name: "Close navigation" }).click();
    await drawer.waitFor({ state: "hidden" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await open.click();
  await drawer.getByRole("link", { name: "About Us" }).click();
  await page.waitForURL(base + "/#about");
  await drawer.waitFor({ state: "hidden" });
  console.log("Guest navigation, dismissal, anchors and six responsive viewports passed");
}
