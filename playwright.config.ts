import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3512);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 150_000,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "zh-HK",
    timezoneId: "Asia/Hong_Kong",
    trace: "off",
  },
  projects: [
    {
      name: "desktop-1440x900",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "tablet-980x1400",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 980, height: 1400 },
        isMobile: false,
        hasTouch: true,
      },
    },
    {
      name: "phone-390x844",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    // 對住真正公務員事務局官方 JSON 跑（server 有 5 分鐘快取）；build 要先做。
    command: `node node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/api/vacancies`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
