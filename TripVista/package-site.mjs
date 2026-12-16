import { build } from "vite";
import { execFileSync } from "node:child_process";
process.env.PORTABLE = "1";
await build({ logLevel: "error" });
execFileSync(
  process.platform === "win32" ? "python" : "python3",
  ["package-site.py"],
  { stdio: "inherit" },
);
