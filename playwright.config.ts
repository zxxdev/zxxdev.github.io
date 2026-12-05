/**
 * End-to-end tests: a real browser opens the built site and uses it as a
 * visitor would. Build first; Playwright starts the preview server itself:
 *
 *   pnpm build && pnpm test:e2e
 *
 * Test titles carry "@<item id>" tags that link them to progress.yml, which is
 * how CI turns these results into the progress badge.
 */
import { defineConfig, devices } from "@playwright/test";

const port = 4321;
const isCI = Boolean(process.env["CI"]);

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  // A stray test.only must never pass CI by running a single test.
  forbidOnly: isCI,
  // No retries: a test that only passes the second time is a problem to fix, not hide.
  retries: 0,
  reporter: [
    ["list"],
    ["junit", { outputFile: "reports/e2e.xml" }],
    ["html", { open: "never", outputFolder: "reports/playwright" }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${String(port)}`,
    // An English browser by default: with a Spanish one, the home page opens /es/.
    locale: "en-GB",
    trace: "retain-on-failure",
    // The site is local, so Chrome has no reason to reach the internet. Without
    // these flags it calls Google's servers in the background, over HTTP/3 (QUIC).
    launchOptions: { args: ["--disable-quic", "--disable-background-networking"] },
  },
  projects: [
    {
      name: "desktop",
      testIgnore: "**/mobile.e2e.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "phone",
      testMatch: "**/mobile.e2e.ts",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: `pnpm preview --host 127.0.0.1 --port ${String(port)}`,
    url: `http://127.0.0.1:${String(port)}`,
    reuseExistingServer: !isCI,
    timeout: 30_000,
  },
});
