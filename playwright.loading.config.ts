import { defineConfig } from "@playwright/test";

const port = 4174;

/**
 * Loading performance (`docs/design/testing.md`): it needs the real build, divided
 * and compressed as it is online, while the other E2E tests use the development
 * server. One page at a time, because two would share the processor.
 */
export default defineConfig({
  testDir: "./tests/loading",
  workers: 1,
  timeout: 60_000,
  // A page that has become slower fails twice; a hiccup of the machine does not.
  retries: 1,
  expect: { timeout: 30_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    browserName: "chromium",
    locale: "it-IT",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    // Recording the page would slow down what is being measured.
    trace: "off",
  },
  webServer: {
    command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    // A server already running could be serving an old build.
    reuseExistingServer: false,
    timeout: 120_000,
  },
  outputDir: "test-results",
});
