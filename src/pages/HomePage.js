const BasePage = require('./BasePage');
const config = require('../config/env.config');
const selectors = require('../config/selectors.config');
const logger = require('../utils/logger');

class HomePage extends BasePage {
  constructor(page) {
    super(page);
  }

  async open() {
    await this.page.goto(config.urls.base, { waitUntil: 'domcontentloaded' });
    logger.info('Opened HomePage', { url: config.urls.base });
  }

  /**
   * Creates a new endpoint or reuses an existing one if specified.
   *
   * @param {import('@playwright/test').APIRequestContext} requestContext
   * @param {string} endpointName
   * @param {boolean} isReusingEndpoint
   * @returns {Promise<{ endpointUrl: string, reused: boolean }>}
   */
  async createOrReuseEndpoint(requestContext, endpointName, isReusingEndpoint) {
    const endpointUrl = `https://${endpointName}.${config.urls.endpointDomain}`;

    if (isReusingEndpoint) {
      logger.info('Reusing existing endpoint', { endpointName, endpointUrl });
      return { endpointUrl, reused: true };
    }

    logger.info('Creating new endpoint via UI', { endpointName });

    await this.safeFill(selectors.home.endpointInput, endpointName);
    await this.safeClick(selectors.home.createEndpointButton);

    try {
      // Wait for navigation to the console dashboard.
      // This might timeout if network is slow, but we catch it gracefully.
      await this.page.waitForURL(`**/console/**`, {
        timeout: config.execution.navigationTimeout,
      });
    } catch (e) {
      logger.warn('Timed out waiting for dashboard navigation after endpoint creation, proceeding anyway.');
    }

    return { endpointUrl, reused: false };
  }
}

module.exports = HomePage;
