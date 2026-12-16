import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mount } from "./test-build.mjs";
import fs from "node:fs";
const url = process.env.URL || "https://tripvista.test/";
const browser = await chromium.launch({
  ...(process.env.CHROME
    ? { executablePath: process.env.CHROME }
    : process.platform === "win32"
      ? { channel: "chrome" }
      : { executablePath: "/usr/bin/chromium" }),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
let page;
const errors = [];
const shot = async (label) => {
  if (!process.env.SHOTS) return;
  fs.mkdirSync("checks", { recursive: true });
  await page.waitForTimeout(350);
  await page.screenshot({ path: "checks/int-" + label + ".jpg", quality: 85 });
};
const loc = (s) => page.locator(s);
const click = async (s) => loc(s).first().click();
const wait = async (s) => loc(s).first().waitFor();
async function start(width, webgl = false) {
  page = await browser.newPage({
    viewport: { width, height: width > 900 ? 900 : 844 },
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  if (url.includes("tripvista.test")) await mount(page, !!process.env.PORTABLE);
  else await page.route("https://**/*", (r) => r.abort());
  await page.addInitScript((g) => {
    localStorage.setItem("tv.quality", JSON.stringify(g ? "Balanced" : "Lite"));
    localStorage.setItem("tv.pause", "yes");
  }, webgl);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await wait(".to>button");
}
const fits = async () => {
  const size = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
    ...Array.from(document.querySelectorAll("dialog")).flatMap((el) => [
      el.scrollWidth,
      el.clientWidth,
    ]),
  ]);
  assert.ok(
    size[0] <= size[1] + 1 && (!size[2] || size[2] <= size[3] + 1),
    "unexpected overflow " + size,
  );
};
async function planner(width) {
  await start(width);
  await fits();
  await click(".to>button");
  const preview = loc(".location-preview b");
  await loc(".option-city").filter({ hasText: "Manali" }).hover();
  await page.waitForFunction(
    () =>
      document.querySelector(".location-preview b")?.textContent === "Manali",
  );
  await shot("suggestions-" + width);
  await loc(".option-city").first().focus();
  assert.equal(await preview.innerText(), "Goa");
  await page.keyboard.press("Enter");
  await wait(".to>button:has-text('Goa')");
  await click(".cinema-controls button:last-child");
  await click(".daylight-switch button:has-text('Day')");
  await wait('html[data-light="Day"]');
  await click(".daylight-switch button:has-text('Night')");
  await wait('html[data-light="Night"]');
  await shot("lighting-" + width);
  await click("dialog .close");
  await click("[aria-label='Trip planner']:visible");
  await click(".idea-types button:has-text('Mountains')");
  await wait(".idea-info:has-text('Manali')");
  await click(".idea-types button:has-text('Coast')");
  await shot("ideas-" + width);
  await fits();
  await click('[aria-label="Add Goa"]');
  await click('[aria-label="Add Maldives"]');
  await click(".plan-tabs button:last-child");
  await wait(".plan-stop:nth-child(2)");
  await loc('[aria-label="Nights in Goa"]').selectOption("4");
  await wait('.planner b:has-text("6 nights")');
  const from = await loc(".grip").first().boundingBox(),
    to = await loc(".grip").last().boundingBox();
  await page.mouse.move(from.x + 8, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(to.x + 8, to.y + 10, { steps: 10 });
  await page.mouse.up();
  await wait('.plan-stop:first-child .stop-name:has-text("Maldives")');
  await click('[aria-label="Move Goa up"]');
  await wait('.route-trace svg[aria-label="Delhi to Goa to Maldives"]');
  await shot("planner-" + width);
  await fits();
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait('html[data-light="Night"]');
  await click('[aria-label="Trip planner"]:visible');
  await wait('.planner b:has-text("6 nights")');
  await click(".planner .primary");
  await page.waitForURL(/results/);
  const q = JSON.parse(decodeURIComponent(page.url().split("?q=")[1]));
  assert.equal(q.to, "Goa");
  assert.equal(q.mode, "Multi City");
  assert.equal(q.legs[0].to, "Maldives");
  assert.equal(Date.parse(q.legs[0].start) - Date.parse(q.start), 4 * 86400000);
  await page.waitForTimeout(1100);
  await fits();
  await shot("results-" + width);
  console.log(
    "Preview, lighting, saved itinerary, drag, keyboard controls and flight search passed at",
    width,
  );
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await wait(".pin-stop");
  await click(".pin-stop");
  await wait(".planner");
  await click("dialog .close");
  await loc(".zone-night").scrollIntoViewIfNeeded();
  await click('.mini-earth [data-place="Dubai"]');
  await wait('.atlas-destination b:has-text("Dubai")');
  await shot("atlas-" + width);
  await click(".atlas-actions .add-stop");
  await wait('.plan-stop .stop-name:has-text("Dubai")');
  await click("dialog .close");
  await click(".country-fare");
  await page.waitForURL(/details/);
  await page.waitForTimeout(800);
  await shot("detail-" + width);
  console.log("Postcard, globe, route and package details passed at", width);
  await page.close();
}
try {
  if (!process.env.GLONLY)
    for (const width of (process.env.WIDTHS || "1440,390,320")
      .split(",")
      .map(Number))
      await planner(width);
  if (!process.env.NOGL) {
    await start(1176, true);
    await wait(".plan-button");
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("WebGL"))
        console.log(m.text().slice(0, 180));
    });
    // Enable 3D once the atlas is visible, avoiding competing intro and hero contexts on software renderers.
    await page.evaluate(() => {
      document
        .querySelector(".zone-night")
        .scrollIntoView({ block: "center", behavior: "instant" });
      document.querySelector(".motion-control").click();
    });
    await wait(".world.rendered canvas");
    console.log("Earth canvas rendered");
    await page.waitForFunction(
      () => {
        const selected = document.querySelector(
          '.geo-pins [aria-pressed="true"]',
        );
        return (
          selected &&
          !selected.hidden &&
          Math.abs(parseFloat(selected.style.left) - 50) < 1
        );
      },
      null,
      { timeout: 75000 },
    );
    await shot("earth");
    const pin = loc('.geo-pins [data-place="Dubai"]:visible');
    await pin.waitFor();
    const pt = await pin.boundingBox();
    await page.mouse.click(pt.x + pt.width / 2, pt.y + pt.height / 2);
    await wait('.atlas-destination b:has-text("Dubai")');
    await shot("earth-selected");
    console.log("3D globe marker passed");
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(
    e.message,
    await page
      .evaluate(() => [
        document.querySelector(".world")?.className,
        document.documentElement.dataset.quality,
        !!document.createElement("canvas").getContext("webgl2"),
      ])
      .catch(() => ""),
  );
  await shot("failed").catch(() => {});
  console.log(
    page?.url(),
    await loc("body")
      .innerText()
      .then((t) => t.slice(-460))
      .catch(() => ""),
  );
  throw e;
} finally {
  await browser.close();
}
