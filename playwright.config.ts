import { cpSync, mkdirSync, rmSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const PORT = 3100;
const DATA = ".e2e";

// Orders change the stock, so the tests work on a copy of the sample books. The workers load
// this file too, but only the main process may prepare the copy.
if (process.env.TEST_WORKER_INDEX === undefined) {
  rmSync(DATA, { recursive: true, force: true });
  mkdirSync(DATA);
  cpSync("data/books-sample.json", `${DATA}/books.json`);
}

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Uses the installed Chrome, so no other browser has to be downloaded.
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}/api/books?size=1`,
    timeout: 180_000,
    env: {
      REPO_TYPE: "FILE",
      BOOKS_FILE: `${DATA}/books.json`,
      ORDERS_FILE: `${DATA}/orders.json`,
    },
  },
});
