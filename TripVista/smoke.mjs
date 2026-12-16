import { mount } from "./test-build.mjs";
import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : "/usr/bin/chromium"),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
let p = await b.newPage({ viewport: { width: 1440, height: 950 } });
await p.addInitScript(() => {
  if (!sessionStorage.getItem("__tripvistaSmokeInitialized")) {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem("__tripvistaSmokeInitialized", "1");
  }
  localStorage.setItem("tv.quality", '"Lite"');
});
p.on("pageerror", (e) => console.log(e.message));
p.setDefaultTimeout(24000);
if (process.env.URL === "https://tripvista.test/") await mount(p);
await p.goto(process.env.URL || "http://localhost:5173", {
  waitUntil: "domcontentloaded",
});
await p.waitForTimeout(1800);
console.log((await p.locator("body").innerText()).slice(0, 150));
await p.screenshot({ path: "checks/desktop.png" });
await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(400);
await p.screenshot({ path: "checks/mobile.png" });
const click = (t) => p.getByText(t, { exact: true }).first().click();
await click("Search flights");
await click("Select flight");
const guestCartBeforeBooking = await p.evaluate(() =>
  JSON.stringify(JSON.parse(sessionStorage.getItem("tv.guest") || "{}").cart || []),
);
await click("Book Now");
await p.getByText("Please log in first to continue booking.").waitFor();
await p.waitForURL("**/login");
const guestCartAfterBooking = await p.evaluate(() =>
  JSON.stringify(JSON.parse(sessionStorage.getItem("tv.guest") || "{}").cart || []),
);
if (guestCartAfterBooking !== guestCartBeforeBooking)
  throw new Error("Book Now added an item to the guest cart before login.");
await click("Demo Login");
await p.waitForURL("**/checkout");
await p.locator("header .cart > b").waitFor();
await click("Continue");
for (let [i, v] of ["Demo Guest", "22", "Female", "Indian"].entries())
  await p.locator("fieldset input").nth(i).fill(v);
await click("Continue");
for (let [i, v] of [
  "test@example.org",
  "9999999999",
  "Demo address",
  "Delhi",
  "Delhi",
  "110001",
].entries())
  await p.locator("section input").nth(i).fill(v);
await click("Continue");
await click("Simulate payment failure");
await p.locator("form section button.primary").click();
await click("Retry payment");
await p.waitForURL("**/receipt/*");
await p.reload();
await p.locator(".boarding-pass").waitFor();
const dl = p.waitForEvent("download");
await click("Download PDF receipt");
console.log("Downloaded", (await dl).suggestedFilename());
await p.locator("main").getByText("My Trips").click();
await p.getByText("View booking & receipt").waitFor();
console.log("passed");
await b.close();
