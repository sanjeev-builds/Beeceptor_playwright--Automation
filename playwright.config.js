// playwright.config.js
const { defineConfig, devices } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const config = require('./src/config/env.config');

const AUTH_FILE = path.resolve(process.cwd(), '.auth/user.json');
const hasStoredAuth = fs.existsSync(AUTH_FILE);

module.exports = defineConfig({
  testDir: './tests',
  outputDir: './reports/test-results',
  timeout: 120_000,
  expect: {
    timeout: config.execution.defaultTimeout,
  },

  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 1,
  workers: config.execution.workers,

  // Only runs the login flow when BEECEPTOR_EMAIL/PASSWORD are configured
  // (see fixtures/globalSetup.js — it no-ops otherwise).
  globalSetup: require.resolve('./src/fixtures/globalSetup.js'),

  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html-report', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
  ],

  use: {
    baseURL: config.urls.base,
    headless: config.execution.headless,
    slowMo: config.execution.slowMo,
    actionTimeout: config.execution.defaultTimeout,
    navigationTimeout: config.execution.navigationTimeout,

    // Evidence capture per assignment requirements.
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',

    ...(hasStoredAuth ? { storageState: AUTH_FILE } : {}),
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],
});
