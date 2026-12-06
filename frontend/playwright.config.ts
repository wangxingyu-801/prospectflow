import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',

  use: {
    baseURL: 'http://127.0.0.1:5175',
    browserName: 'chromium',
  },

  webServer: {
   command: 'VITE_LIVE_SEARCH=1 npm run dev -- --host 127.0.0.1 --port 5175 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:5175',
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
