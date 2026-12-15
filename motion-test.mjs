import { mount } from "./test-build.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : "/usr/bin/chromium"),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const failures = [];
async function check(width, portable = false) {
  const p = await browser.newPage({ viewport: { width, height: 880 } });
  p.setDefaultTimeout(60000);
  p.on("pageerror", (e) => {
    console.log(e.message);
    failures.push(e.message);
  });
  await p.addInitScript(() => {
    localStorage.setItem("tv.quality", '"Lite"');
  });
  await mount(p, portable);
  await p.goto("https://tripvista.test/");
  const tabs = p.locator(".categories button"),
    stage = p.locator(".hero-stage"),
    panel = p.locator(".engine");
  await tabs.first().waitFor();
  await p.locator(".earth-intro").waitFor({ state: "detached" });
  await p.waitForTimeout(550);
  const top = (await panel.boundingBox()).y;
  for (let i = 0; i < 10; i++) {
    await tabs.nth(i).click();
    await p.locator('[data-scene="' + i + '"]').waitFor();
    await p.waitForFunction(
      () => document.querySelectorAll(".landscape").length === 1,
    );
    await p.waitForTimeout(i === 0 ? 150 : 125);
    await p
      .locator('[data-scene="' + i + '"] > :last-child')
      .waitFor({ state: "attached" });
    const info = await p.evaluate(() => ({
      text: document.querySelector("h1").innerText,
      height: document.querySelector(".engine").offsetHeight,
      overflow: document.documentElement.scrollWidth - innerWidth,
      scenes: document.querySelectorAll(".landscape").length,
      images: [...document.querySelectorAll("img")].filter(
        (i) => i.complete && !i.naturalWidth,
      ).length,
    }));
    console.log(
      width,
      i,
      info.text,
      info.height,
      info.overflow,
      info.scenes,
      info.images,
    );
    if (
      info.overflow ||
      info.images ||
      info.scenes !== 1 ||
      Math.abs((await panel.boundingBox()).y - top) > 2
    )
      failures.push([width, i, info]);
    await p.screenshot({
      path: "checks/tv-" + width + "-" + i + ".png",
      clip: { x: 0, y: 0, width, height: i ? 300 : 855 },
    });
    if (i === 0) {
      const jet = p.locator(".jet");
      const x = (await jet.boundingBox()).x;
      await p.waitForTimeout(240);
      assert.notEqual((await jet.boundingBox()).x, x);
      await p.locator(".swap").click();
      assert.match(await p.locator(".from strong").innerText(), /Mumbai/);
      await p.locator(".motion-control").click();
      await p.waitForTimeout(160);
      const aircraft = await jet.boundingBox();
      await p.waitForTimeout(260);
      assert.deepEqual(aircraft, await jet.boundingBox());
      await p.locator(".motion-control").click();
    }
    if ([4, 5, 6].includes(i)) {
      const v = p.locator(".coach").first(),
        x = (await v.boundingBox()).x;
      await p.waitForTimeout(220);
      assert.notEqual((await v.boundingBox()).x, x);
    }
    if (i === 0 && width === 1440) {
      await p.locator(".field.start>button").click();
      await p.locator(".react-datepicker__navigation--next").click();
      await p.keyboard.press("Escape");
      await p.locator(".people>button").click();
      await p.locator(".people .pop button").nth(1).click();
      await p.getByText("Done", { exact: true }).click();
      assert.match(await p.locator(".people strong").innerText(), /2/);
    }
    if (i === 9) {
      await p.locator(".form-body button").first().click();
      await p.waitForTimeout(500);
      assert.match(await p.locator(".form-body h2").innerText(), /USD/);
    }
  }
  for (const i of [1, 6, 7, 3, 2, 0]) await tabs.nth(i).click();
  await p.waitForTimeout(1000);
  assert.equal(await stage.locator(".landscape").count(), 1);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.waitForTimeout(160);
  await p.locator(".motion-control").waitFor({ state: "detached" });
  const first = await p.locator(".jet").boundingBox();
  await p.waitForTimeout(260);
  assert.deepEqual(first, await p.locator(".jet").boundingBox());
  await p.close();
}
try {
  await check(1440);
  await check(390, true);
  await check(320);
  await check(820);
  assert.deepEqual(failures, []);
  console.log("All motion checks passed");
} finally {
  await browser.close();
}
