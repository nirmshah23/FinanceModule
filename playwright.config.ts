import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4317';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: 'npm run start -- --host 127.0.0.1 --port 4317',
    url: baseURL,
    timeout: 120_000,
  },
});
