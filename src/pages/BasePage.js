const logger = require('../utils/logger');
const config = require('../config/env.config');

class BasePage {
  constructor(page) {
    this.page = page;
  }

  /**
   * Resolves an ordered list of candidate strategies into a single Playwright Locator
   * using `.or()` chaining for resilience.
   *
   * @param {Array<Object>} candidates - List of selector configurations
   * @returns {import('@playwright/test').Locator}
   */
  resolveLocator(candidates) {
    if (!candidates || candidates.length === 0) {
      throw new Error('No selector candidates provided.');
    }

    let resolvedLocator = this._buildStrategy(candidates[0]);

    for (let i = 1; i < candidates.length; i++) {
      resolvedLocator = resolvedLocator.or(this._buildStrategy(candidates[i]));
    }

    return resolvedLocator;
  }

  _buildStrategy(candidate) {
    switch (candidate.type) {
      case 'role':
        return this.page.getByRole(candidate.role, { name: candidate.value });
      case 'label':
        return this.page.getByLabel(candidate.value);
      case 'text':
        return this.page.getByText(candidate.value);
      case 'testId':
        return this.page.getByTestId(candidate.value);
      case 'css':
      default:
        return this.page.locator(candidate.value);
    }
  }

  /**
   * Shorthand for resolving a locator and waiting for it to be visible.
   */
  async waitVisible(candidates, timeout = config.execution.defaultTimeout) {
    const loc = this.resolveLocator(candidates);
    await loc.first().waitFor({ state: 'visible', timeout });
    return loc.first();
  }

  /**
   * Safe click that waits for visibility and actionability.
   */
  async safeClick(candidates, options = {}) {
    const loc = await this.waitVisible(candidates, options.timeout);
    await loc.click(options);
  }

  /**
   * Safe fill that waits for visibility before typing.
   */
  async safeFill(candidates, value, options = {}) {
    const loc = await this.waitVisible(candidates, options.timeout);
    await loc.fill(value, options);
  }

  /**
   * Takes a screenshot and attaches it. Returns the buffer.
   */
  async screenshot(name) {
    try {
      const buffer = await this.page.screenshot({
        path: `screenshots/${name}-${Date.now()}.png`,
        fullPage: true,
      });
      return buffer;
    } catch (error) {
      logger.warn(`Failed to take screenshot '${name}':`, error.message);
      return null;
    }
  }
}

module.exports = BasePage;
