import { defineConfig } from '@playwright/test';

const port = 4300;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './test/browser',
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chromium',
    viewport: {width: 390, height: 844},
    isMobile: true,
    hasTouch: true,
    actionTimeout: 6000,
    navigationTimeout: 10000,
  },
  webServer: {
    command: `npm start -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 45_000,
  },
});
