import { defineConfig } from '@playwright/test'

process.loadEnvFile('.env.local')

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://localhost:3000', trace: 'off' },
  webServer: { command: 'npm run dev', url: 'http://localhost:3000/login', reuseExistingServer: false, timeout: 120_000 },
})
