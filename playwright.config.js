import { defineConfig } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://localhost:4173";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: BASE_URL },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "python3 -m http.server 4173",
        url: "http://localhost:4173/",
        reuseExistingServer: true,
      },
  projects: [
    { name: "desktop", use: { viewport: { width: 1920, height: 1080 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 } } },
  ],
});
