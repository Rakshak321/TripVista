// Exercise the production build in Chromium without a separate web server.
import path from "node:path";
export async function mount(page, portable = false) {
  await page.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== "tripvista.test") return r.abort();
    const file = path.resolve(
      "dist",
      u.pathname === "/"
        ? portable
          ? "TripVista.html"
          : "index.html"
        : u.pathname.slice(1),
    );
    if (!file.startsWith(path.resolve("dist") + path.sep)) return r.abort();
    return r.fulfill({ path: file }).catch(() => r.abort());
  });
}
