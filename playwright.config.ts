import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'web-student',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.APP_ORIGIN || 'http://localhost:3000',
      },
    },
    {
      name: 'web-mobile',
      use: {
        ...devices['iPhone 12'],
        baseURL: process.env.APP_ORIGIN || 'http://localhost:3000',
      },
    },
    {
      name: 'admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.ADMIN_ORIGIN || 'http://localhost:3001',
      },
    },
  ],
});
