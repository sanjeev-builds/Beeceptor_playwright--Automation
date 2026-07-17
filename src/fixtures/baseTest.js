const { test: baseTest } = require('@playwright/test');
const HomePage = require('../pages/HomePage');
const DashboardPage = require('../pages/DashboardPage');
const MockRulesPage = require('../pages/MockRulesPage');

/**
 * Extended Playwright test that injects all POM instances as fixtures.
 */
const test = baseTest.extend({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  mockRulesPage: async ({ page }, use) => {
    await use(new MockRulesPage(page));
  },
});

module.exports = {
  test,
  expect: test.expect,
};
