const BasePage = require('./BasePage');
const selectors = require('../config/selectors.config');
const logger = require('../utils/logger');

class MockRulesPage extends BasePage {
  constructor(page) {
    super(page);
  }

  /**
   * Configures a synchronous HTTP Callout rule on the primary endpoint.
   */
  async createHttpCalloutRule({ triggerPath, calloutTargetUrl, bodyTemplate }) {
    logger.info('Creating HTTP Callout rule', { triggerPath, calloutTargetUrl });

    // Wait for the New Rule button group to appear, ensuring the modal is loaded
    const btnGroup = this.page.locator('.btn-group').filter({ has: this.page.locator('#createNew') }).first();
    await btnGroup.waitFor({ state: 'visible', timeout: 15000 });
    
    // Click the specific dropdown toggle next to "Create New Rule"
    await btnGroup.locator('.dropdown-toggle').click();
    
    // Wait for the New Callout Rule option and click it
    const calloutOption = this.resolveLocator(selectors.mockRules.newCalloutRuleOption);
    await calloutOption.first().waitFor({ state: 'visible', timeout: 5000 });
    await calloutOption.first().click();

    // Depending on the UI, select "HTTP Callout" (or similar) from a dropdown if necessary.
    // If it's a combobox or select:
    const ruleTypeSelect = this.resolveLocator(selectors.mockRules.ruleTypeDropdown);
    if ((await ruleTypeSelect.count()) > 0 && (await ruleTypeSelect.first().isVisible())) {
      await ruleTypeSelect.first().selectOption({ label: 'HTTP Callout' }).catch(() => null);
    }

    await this.safeFill(selectors.mockRules.triggerPathInput, triggerPath);
    await this.safeFill(selectors.mockRules.calloutTargetUrlInput, calloutTargetUrl);
    
    // Fill the body template if provided
    if (bodyTemplate) {
      // The "Configure payload" dropdown defaults to "Forward original payload",
      // which renders the body as a disabled/hidden <input> and keeps the real
      // <textarea> out of the DOM. Switch it to the custom-payload option first
      // so the editable textarea is revealed.
      const payloadDropdown = this.resolveLocator(selectors.mockRules.configurePayloadDropdown);
      if ((await payloadDropdown.count()) > 0 && (await payloadDropdown.first().isVisible())) {
        await payloadDropdown.first().selectOption({ value: 'custom' }).catch(() => null);
      }

      const bodyInput = this.resolveLocator(selectors.mockRules.bodyTemplateInput);

      // Sometimes Monaco editor needs a click before typing, or fallback to regular fill.
      try {
        await bodyInput.first().click();
        // clear existing text if any
        await this.page.keyboard.press('Control+A');
        await this.page.keyboard.press('Backspace');
        await bodyInput.first().fill(bodyTemplate);
      } catch (e) {
        logger.warn('Failed to fill body via standard means, trying raw locator fill');
        await this.safeFill(selectors.mockRules.bodyTemplateInput, bodyTemplate);
      }
    }

    await this.safeClick(selectors.mockRules.saveRuleButton);
    // Give it a moment to save and close the modal/form
    await this.page.waitForTimeout(1000);
  }

  async deleteAllRules() {
    logger.info('Deleting all mock rules via UI');
    try {
      const deleteBtn = this.resolveLocator(selectors.mockRules.deleteAllRulesButton);
      if ((await deleteBtn.count()) > 0 && (await deleteBtn.first().isVisible())) {
        await this.safeClick(selectors.mockRules.deleteAllRulesButton);
        await this.safeClick(selectors.mockRules.confirmDeleteButton);
        // Wait for UI to reflect deletion
        await this.page.waitForTimeout(1000);
      } else {
        logger.info('No rules to delete in UI');
      }
    } catch (e) {
      logger.warn('Failed to delete rules via UI', { error: e.message });
    }
  }
}

module.exports = MockRulesPage;
