import { chromium } from "playwright";
import { mount } from "../test-build.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 980, height: 850 } });
  p.setDefaultTimeout(45000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    localStorage.setItem("tv.quality", JSON.stringify("Balanced")),
  );
  await mount(p);
  await p.goto("https://tripvista.test/");
  await p.locator(".earth-intro").waitFor({ state: "detached" });
  for (const k of [0, 4, 5, 6, 8, 9]) {
    await p.locator(".categories button").nth(k).click();
    await p.locator(".scene-" + k).waitFor();
    const sel = k === 8 ? ".visa-earth" : ".sky .scene-" + k;
    await p.locator(sel + " canvas").waitFor();
    if (k === 8)
      await p.locator(".tools-box select").first().selectOption("France");
    await p.waitForTimeout(600);
    console.log(
      k,
      await p.locator(sel + " canvas").evaluate((el) => [el.width, el.height]),
    );
    if ([5, 9].includes(k))
      await p.screenshot({ path: "checks/model-" + k + ".jpg", quality: 80 });
  }
  await p.locator(".categories button").nth(6).click();
  await p.locator(".search").click();
  await p.locator(".listing button.primary").first().click();
  await p.locator(".car-preview canvas").waitFor();
  await p.screenshot({ path: "checks/taxi.jpg", quality: 80 });
  assert.deepEqual(errors, []);
  console.log("3D scenes passed");
} finally {
  await browser.close();
}
