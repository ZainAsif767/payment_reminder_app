import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.mjs',
  timeout: 60000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:5241', channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5241 --strictPort',
    url: 'http://127.0.0.1:5241',
    reuseExistingServer: false,
    env: {
      VITE_FIREBASE_PROJECT_ID: 'demo-duewise',
      VITE_FIREBASE_APIKEY: 'local-test-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo-duewise.firebaseapp.com',
      VITE_FIREBASE_APP_ID: 'local',
    },
  },
})
