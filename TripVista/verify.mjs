import { mount } from "./test-build.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : "/usr/bin/chromium"),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
let p = await b.newPage({ viewport: { width: 1280, height: 900 } }),
  errors = [];
await p.addInitScript(() => localStorage.setItem("tv.quality", '"Lite"'));
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(24000);
let home = process.env.URL || "http://localhost:5173";
if (process.env.URL === "https://tripvista.test/") await mount(p);
await p.goto(home);
await p.locator(".earth-intro").waitFor({ state: "detached" });
for (let k = 0; k < 10; k++) {
  await p.locator(".categories button").nth(k).click();
  if (k < 8) {
    await p.locator(".search").click();
    await p.locator(".listing").first().waitFor();
    await p.locator(".listing button.primary").first().click();
    await p.locator(".right aside").waitFor();
    if (k === 5) await p.locator(".grid button").first().click();
    await p.getByText("Add to Cart", { exact: true }).first().click();
    await p.locator(".logo").click();
  }
  console.log(k, "ok");
}
await p.locator("header .cart").click();
await p.locator('input[placeholder="Coupon code"]').fill("TRAVEL10");
await p.getByText("Apply", { exact: true }).click();
await p.getByText("TRAVEL10 ×").waitFor();
await p.locator(".login").click();
await p.getByText("Demo Admin").click();
await p
  .getByText("Monthly revenue")
  .waitFor({ timeout: 40000 })
  .catch(async (e) => {
    console.log(
      errors,
      p.url(),
      (await p.locator("body").innerText()).slice(0, 600),
    );
    throw e;
  });
await p.locator("aside").getByText("Coupons").click();
await p.getByText("Create", { exact: true }).click();
await p.locator("dialog input").first().fill("NEW");
await p.locator("dialog input").last().fill("25%");
await p.getByText("Save", { exact: true }).click();
await p.locator("td").getByText("NEW").waitFor();
for (const path of [
  "/results?q=Goa",
  "/details/0?q=" + encodeURIComponent(JSON.stringify({ k: 99 })),
  "/details/9999",
]) {
  await p.goto(home + "#" + path);
  await p.getByText("Return Home", { exact: true }).waitFor();
}
// Exercise damaged cached records only in this isolated test profile.
await p.evaluate(() => {
  localStorage.setItem("tv.catalog", "{");
  localStorage.setItem("tv.db", "{");
});
await p.goto(home);
await p.reload();
await p.locator(".engine").waitFor();
console.log("Malformed search links and damaged catalogue recovery passed");
console.log(errors);
assert.equal(errors.length, 0);
await b.close();
