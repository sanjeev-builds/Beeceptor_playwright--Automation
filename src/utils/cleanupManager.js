const config = require('../config/env.config');
const logger = require('./logger');
const apiHelper = require('./apiHelper');

class CleanupManager {
  /**
   * Orchestrates teardown of created data (Rules and/or Endpoints).
   * Ensures it never throws an error, to avoid failing the test block during cleanup.
   */
  async cleanupAll({ request, mockRulesPage, primaryEndpointName, receiverEndpointName }) {
    if (!config.cleanup.enabled) {
      logger.info('Cleanup is disabled via config, skipping');
      return { skipped: true };
    }

    logger.info('Starting cleanup process');
    const cleanupResult = { success: true, details: [] };

    try {
      // 1. If we have UI access via the POM, we can attempt to clear rules there
      if (mockRulesPage) {
        await mockRulesPage.deleteAllRules();
        cleanupResult.details.push('UI rule deletion attempted');
      }

      // 2. If API Key is present, ensure rules are gone via API
      if (config.credentials.apiKey) {
        const primaryRulesDeleted = await apiHelper.deleteAllRules(request, primaryEndpointName);
        if (primaryRulesDeleted) cleanupResult.details.push('API rule deletion: primary endpoint');
      }

      // 3. Hard-delete endpoints if requested
      if (config.cleanup.deleteEndpoints && config.credentials.apiKey) {
        const primaryDeleted = await apiHelper.deleteEndpoint(request, primaryEndpointName);
        if (primaryDeleted) cleanupResult.details.push('Hard-deleted primary endpoint');

        if (receiverEndpointName && receiverEndpointName !== primaryEndpointName) {
          const receiverDeleted = await apiHelper.deleteEndpoint(request, receiverEndpointName);
          if (receiverDeleted) cleanupResult.details.push('Hard-deleted receiver endpoint');
        }
      }
    } catch (e) {
      logger.warn('Cleanup process encountered an error', { error: e.message });
      cleanupResult.success = false;
      cleanupResult.error = e.message;
    }

    logger.info('Cleanup process completed', cleanupResult);
    return cleanupResult;
  }
}

const cleanupManager = new CleanupManager();
module.exports = cleanupManager;

// Standalone CLI mode: `npm run clean` / `node src/utils/cleanupManager.js --standalone`.
// Sweeps rules (and optionally hard-deletes the endpoint) for ENDPOINT_NAME
// via the Management API, without spinning up a browser.
if (require.main === module) {
  (async () => {
    const endpointName = config.endpoint.name;
    if (!endpointName) {
      logger.error('Standalone cleanup requires ENDPOINT_NAME to be set in .env');
      process.exitCode = 1;
      return;
    }
    if (!config.credentials.apiKey) {
      logger.error('Standalone cleanup requires BEECEPTOR_API_KEY to be set in .env');
      process.exitCode = 1;
      return;
    }

    const { request } = require('@playwright/test');
    const apiContext = await request.newContext();
    try {
      const result = await cleanupManager.cleanupAll({
        request: apiContext,
        mockRulesPage: null,
        primaryEndpointName: endpointName,
        receiverEndpointName: endpointName,
      });
      logger.info('Standalone cleanup finished', result);
      if (!result.success) process.exitCode = 1;
    } finally {
      await apiContext.dispose();
    }
  })();
}
