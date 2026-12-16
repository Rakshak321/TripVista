import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mount } from "./test-build.mjs";

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : "/usr/bin/chromium"),
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1360, height: 940 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => {
  errors.push(error.message);
  console.error(error);
});
page.setDefaultTimeout(12000);
const home = process.env.URL || "https://tripvista.test/";
if (home === "https://tripvista.test/")
  await mount(page, !!process.env.PORTABLE);
await page.addInitScript(() => {
  localStorage.setItem("tv.quality", '"Lite"');
  localStorage.setItem("tv.pause", "yes");
});
const visible = (text) =>
  page.getByText(text, { exact: true }).first().waitFor();
const click = (text) => page.getByText(text, { exact: true }).first().click();
const field = (name) => page.locator('form [name="' + name + '"]').first();
async function fill(values) {
  for (const [key, value] of Object.entries(values))
    await field(key).fill(value);
}
async function capture(name, width) {
  await page.setViewportSize({ width, height: 920 });
  assert(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        [
          ...document.querySelectorAll(
            "main form, main input, main select, main textarea",
          ),
        ].every((el) => {
          const box = el.getBoundingClientRect();
          return box.left >= 0 && box.right <= innerWidth + 1;
        }),
    ),
    "Overflow in " + name + " at " + width,
  );
  if (process.env.SHOTS)
    await page.screenshot({
      path: "dist/" + name + width + ".png",
      fullPage: true,
    });
}
const password = "Test-local-99";
const account = {
  name: "Test Host",
  contact: "host@example.org",
  phone: "9876543210",
};
async function signup(user) {
  await click("Create Account");
  await visible("Continue with Google");
  await fill({ ...user, password, confirm: password });
  await field("terms").check();
  await page.locator(".auth button.primary").click();
}
async function logout() {
  await page.locator("header .login").click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("dialog").getByText("Logout", { exact: true }).click();
  await page.locator(".engine").waitFor();
}
try {
  await page.goto(home, { waitUntil: "domcontentloaded" });
  await page.locator(".engine").waitFor();
  await click("List Your Property");
  await page.waitForURL("**/login");
  await visible("Log in or create an account to list your property.");
  await visible("Continue with Google");
  assert.equal(await page.locator(".google-signin svg").count(), 1);
  await capture("login", 1360);
  await capture("login", 320);
  await click("Login");
  await page.locator(".auth input[aria-invalid=true]").first().waitFor();
  await signup(account);
  await page.waitForURL("**/list-property");
  await visible("Owner details");
  assert.equal(await field("email").inputValue(), account.contact);
  for (const size of [320, 390, 768, 1360]) await capture("property", size);
  await fill({
    ownerName: "   ",
    email: "bad@address",
    phone: "1234567890",
    price: "0",
    bedrooms: "1.5",
    bathrooms: "-2",
    area: "0",
    description: " ",
  });
  await click("Submit property");
  await visible("Add at least one property photo.");
  for (const fieldName of [
    "ownerName",
    "phone",
    "email",
    "title",
    "address",
    "type",
    "price",
    "bedrooms",
    "bathrooms",
    "area",
    "description",
    "photos",
  ])
    assert.equal(
      await field(fieldName).getAttribute("aria-invalid"),
      "true",
      fieldName,
    );
  await field("photos").setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("not an image"),
  });
  await visible("This photo could not be opened. Choose a different file.");
  await capture("errors", 390);
  await fill({
    ownerName: "Private Owner",
    phone: "+44 7911 123456",
    email: "private-owner@example.net",
    title: "Private Villa",
    address: "Private Way, Goa",
    price: "3750",
    bedrooms: "2",
    bathrooms: "1",
    area: "980",
    description: "Private courtyard with a sea view.",
  });
  await field("type").selectOption("Villa");
  await page.getByLabel("Wi-Fi", { exact: true }).check();
  await field("photos").setInputFiles([
    "public/5-640.webp",
    "public/17-640.webp",
  ]);
  await visible("2 of 6 photos added");
  await page.getByLabel("Remove photo 1").click();
  await visible("1 of 6 photos added");
  await click("Submit property");
  await visible("Property submitted successfully");
  await click("View my properties");
  await page.locator(".saved-property summary").click();
  await visible("Private courtyard with a sea view.");
  assert.equal(await page.locator(".saved-property img").count(), 1);
  await capture("saved", 390);
  await page.reload();
  await page.locator(".saved-property summary").click();
  await visible("Private Way, Goa");
  await click("Account Settings");
  await click("Show password recovery code");
  const recovery = await page.locator("main code").innerText();
  await logout();
  const stored = await page.evaluate(() =>
    JSON.stringify([localStorage, sessionStorage, history.state]),
  );
  for (const text of [
    account.name,
    account.contact,
    account.phone,
    password,
    recovery,
    "Private Villa",
    "private-owner@",
    "data:image/",
    "tv.access",
  ])
    assert(!stored.includes(text), "Leaked " + text);
  for (const path of [
    "/receipt/TV123",
    "/wishlist",
    "/checkout",
    "/admin",
    "/list-property",
    "/account/My%20Properties?sort=new#first",
  ]) {
    await page.goto(home + "#" + path);
    await page.waitForURL("**/login");
    assert.equal(
      await page
        .locator(".saved-property, .property-page, .boarding-pass")
        .count(),
      0,
    );
  }
  await page.reload();
  await fill({ contact: account.contact, password: "wrong-password" });
  await click("Login");
  await page.getByText(/Incorrect email/).waitFor();
  await signup({
    name: "Another User",
    contact: "different@example.org",
    phone: "9876543211",
  });
  await visible("No properties submitted yet.");
  assert(page.url().endsWith("/account/My%20Properties?sort=new#first"));
  await page.goto(home + "#/admin");
  await visible("Administrator access required");
  await logout();
  await page.goto(home + "#/account/My%20Properties");
  await click("Forgot password?");
  await fill({
    contact: account.contact,
    code: "123456",
    password: "New-local-99",
    confirm: "New-local-99",
  });
  await page.locator(".auth button.primary").click();
  await visible("Check your account details and recovery code.");
  await field("code").fill(recovery);
  await page.locator(".auth button.primary").click();
  await visible("Login to TripVista");
  await fill({ contact: account.phone, password: "New-local-99" });
  await field("remember").check();
  await click("Login");
  await page.locator(".saved-property summary").click();
  await visible("Private Way, Goa");
  const otherTab = await context.newPage();
  if (home === "https://tripvista.test/")
    await mount(otherTab, !!process.env.PORTABLE);
  await otherTab.goto(home + "#/account/My%20Properties", {
    waitUntil: "domcontentloaded",
  });
  await otherTab.locator(".saved-property summary").waitFor();
  await logout();
  await otherTab.locator(".engine").waitFor();
  assert.equal(await otherTab.locator(".saved-property").count(), 0);
  await otherTab.close();
  await page.goto(home + "#/account/My%20Properties");
  await click("Demo Admin");
  await visible("No properties submitted yet.");
  assert.deepEqual(errors, []);
  console.log(
    "Property validation, photo uploads, private storage, route return, account isolation and recovery passed",
  );
} catch (error) {
  console.error(
    page.url(),
    await page.locator("form .form-error").allTextContents(),
  );
  throw error;
} finally {
  await context.close();
  await browser.close();
}
