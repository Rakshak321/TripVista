import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mount } from "./test-build.mjs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : "/usr/bin/chromium"),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
async function open(width, quality) {
  const page = await browser.newPage({
    viewport: { width, height: width < 800 ? 844 : 900 },
    isMobile: width < 800,
    hasTouch: width < 800,
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await page.addInitScript((q) => {
    if (q) localStorage.setItem("tv.quality", JSON.stringify(q));
    localStorage.setItem("tv.visited", "1");
  }, quality);
  await mount(page);
  await page.goto("https://tripvista.test/", { waitUntil: "domcontentloaded" });
  const intro = page.locator(".earth-intro");
  await intro.waitFor();
  page.introDuration = await intro.evaluate((el) =>
    parseFloat(getComputedStyle(el).animationDuration),
  );
  await page.locator(".engine").waitFor();
  return page;
}
async function performanceCheck(width) {
  const p = await open(width);
  assert.equal(p.introDuration, 5.6);
  await p.locator(".earth-intro").waitFor({ state: "detached" });
  await p.waitForTimeout(3700);
  console.log(
    width,
    await p.evaluate(async () => {
      const start = performance.now();
      let count = 0,
        late = 0,
        last = start;
      while (performance.now() - start < 2500) {
        await new Promise(requestAnimationFrame);
        count++;
        if (performance.now() - last > 50) late++;
        last = performance.now();
      }
      const video = document.querySelector(".sky video");
      return {
        fps: +((count * 1000) / (last - start)).toFixed(1),
        late,
        level: document.documentElement.dataset.quality,
        webgl: !!document.querySelector("canvas"),
        video: video?.currentTime,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    }),
  );
  await p.screenshot({ path: "checks/perf-" + width + ".jpg", quality: 90 });
  await p.close();
}
async function flows() {
  const p = await open(1280, "Lite");
  const click = (title) => p.getByText(title, { exact: true }).first().click();
  const close = () => p.locator("dialog .close").click();
  const intro = p.locator(".earth-intro");
  assert.equal(p.introDuration, 5.6);
  await intro.waitFor({ state: "detached" });
  await p.getByLabel("Next scene").click();
  assert.equal(await p.locator(".from strong").innerText(), "Delhi");
  await p.locator(".route-button").click();
  await p.locator(".map-route").waitFor({ state: "attached" });
  await close();
  const sound = p.locator(".cinema-controls button").first();
  assert.equal(await sound.getAttribute("aria-pressed"), "false");
  await sound.click();
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
  await sound.click();
  await p.locator(".postcard .save").first().click();
  await p.waitForURL("**/login");
  await click("Demo Login");
  await p.locator(".open-card").first().click();
  await p.locator(".panorama").waitFor();
  await p.getByLabel("Next view").click();
  await p.getByLabel("Expand gallery").click();
  await close();
  await p.locator('header nav a[href="#/wishlist"]').click();
  await click("Move to cart");
  await p.locator("header .cart").click();
  await click("Remove");
  await click("Undo");
  await p.locator(".basket-ticket").waitFor();
  console.log("destination, gallery, route, sound, wishlist and cart passed");
  await p.locator(".logo").click();
  await p.locator(".to>button").click();
  await p.locator(".to input").fill("GOI");
  await p.locator(".to .line").first().click();
  await p.locator(".search").click();
  const stops = p.locator(".split aside select").nth(1);
  await stops.selectOption("Non-stop");
  assert.equal(await p.locator(".listing").count(), 2);
  await click("Reset");
  assert.equal(await p.locator(".listing").count(), 6);
  await p.getByLabel("Sort by").selectOption("Highest price");
  await click("Modify search");
  assert.equal(await p.locator(".to strong").innerText(), "Goa");
  await p.locator(".categories button").nth(5).click();
  await p.locator(".search").click();
  await p.locator(".listing button.primary").first().click();
  await click("Upper deck");
  await p.locator(".cabin .grid button").first().click();
  await click("Add to Cart");
  console.log("search, filters and upper deck passed");
  p.once("dialog", (dialog) => dialog.accept());
  await p.locator("header .login").click();
  await click("Logout");
  await p.locator(".engine").waitFor();
  await p.locator("header .login").click();
  await click("Create Account");
  const values = {
    name: "Test Traveller",
    contact: "tester@example.org",
    phone: "9999999999",
    password: "Fictional-33",
    confirm: "Fictional-33",
  };
  for (let [k, v] of Object.entries(values))
    await p.locator("dialog input[name=" + k + "]").fill(v);
  await p.locator("dialog input[required][type=checkbox]").check();
  await p.locator("dialog button.primary").click();
  await p.locator(".welcome-pass").waitFor();
  assert(
    !(await p.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage]).includes("Fictional-33"),
    )),
  );
  await click("Start exploring");
  await p.locator("header .login").click();
  await click("Overview");
  await p.locator(".journal").waitFor();
  await p.goto("https://tripvista.test/#/lost");
  await click("Return Home");
  await p.locator(".engine").waitFor();
  await p.locator('button[aria-label="Experience settings"]').click();
  await p.evaluate(() => {
    const o = new MutationObserver(() => {
      const btn = document.querySelector(".earth-intro button");
      if (btn) {
        o.disconnect();
        btn.click();
        window.skipped = true;
      }
    });
    o.observe(document.body, { childList: true, subtree: true });
  });
  await click("Replay Experience");
  await p.waitForFunction(() => window.skipped);
  await p.locator(".earth-intro").waitFor({ state: "detached" });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator(".motion-control").waitFor({ state: "detached" });
  assert.equal(await p.locator("canvas,video").count(), 0);
  await p.close();
  console.log(
    "signup, privacy, dashboard, 404, replay and reduced motion passed",
  );
}
try {
  if (!process.env.PERF) await flows();
  if (!process.env.FLOWS)
    for (const width of [1440, 390]) await performanceCheck(width);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
