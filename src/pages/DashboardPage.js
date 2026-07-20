const BasePage = require('./BasePage');
const config = require('../config/env.config');
const selectors = require('../config/selectors.config');
const logger = require('../utils/logger');
const retryHelper = require('../utils/retryHelper');

class DashboardPage extends BasePage {
  constructor(page) {
    super(page);
  }

  async open(endpointName) {
    const dashboardUrl = `${config.urls.app}/console/${endpointName}`;
    await this.page.goto(dashboardUrl, { waitUntil: 'domcontentloaded' });
    logger.info('Opened DashboardPage', { endpointName, dashboardUrl });
    // Every fresh navigation can re-show the cookie banner / onboarding
    // checklist, both of which can intercept clicks on the content beneath
    // them. Dismiss them here so every caller of open() gets a clean page,
    // instead of relying on individual callers to remember to do it.
    await this.dismissOverlays();
  }

  /**
   * Dismisses the cookie-consent banner and the first-run onboarding
   * sidebar, if present. Safe to call repeatedly — no-ops when neither
   * overlay is on screen.
   */
  async dismissOverlays() {
    try {
      const acceptCookies = this.resolveLocator(selectors.dashboard.cookieAcceptButton);
      if (await acceptCookies.count() && (await acceptCookies.first().isVisible({ timeout: 2000 }))) {
        await acceptCookies.first().click();
        logger.info('Dismissed cookie consent banner');
      }
    } catch (e) {
      logger.warn('Cookie banner dismissal skipped', { error: e.message });
    }

    try {
      const dismissLink = this.resolveLocator(selectors.dashboard.onboardingSkipLink);
      if (await dismissLink.first().isVisible({ timeout: 2000 })) {
        await dismissLink.first().click();
        logger.info('Dismissed onboarding sidebar');
      }
    } catch (e) {
      logger.warn('Onboarding sidebar dismissal skipped', { error: e.message });
    }
  }

  async goToMockRules() {
    logger.info('Opening Mock Rules modal');
    const mockRulesLink = this.resolveLocator(selectors.dashboard.mockRulesLink);
    await mockRulesLink.first().evaluate(node => node.click()).catch(() => this.safeClick(selectors.dashboard.mockRulesLink));
    // Modal takes a moment to animate in
    await this.page.waitForTimeout(1000);
  }

  /**
   * Polls the live request log in the UI to find a specific path.
   * Rejects on timeout.
   */
  async waitForRequestInLog(path, timeoutMs = config.execution.defaultTimeout) {
    logger.info('Waiting for request in UI log', { path });

    const matchedRow = await retryHelper.pollUntil(
      async () => {
        const rows = this.resolveLocator(selectors.dashboard.requestLogRows);
        const count = await rows.count();

        for (let i = 0; i < count; i++) {
          const rowText = await rows.nth(i).innerText();
          if (rowText.includes(path)) {
            return rows.nth(i);
          }
        }
        return null;
      },
      (result) => result !== null,
      timeoutMs,
      1000,
    );

    if (!matchedRow) {
      throw new Error(`Request for path ${path} did not appear in UI log within ${timeoutMs}ms`);
    }

    return matchedRow;
  }

  async openRequestRow(matchedRow) {
    await matchedRow.click();
    // Wait a brief moment for the side-panel or details to expand
    await this.page.waitForTimeout(500);
  }
}

module.exports = DashboardPage;
