const logger = require('./logger');

class RetryHelper {
  /**
   * Generic retry wrapper for async functions.
   */
  async retry(fn, retries = 3, delayMs = 1000) {
    let lastError;
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (e) {
        lastError = e;
        logger.warn(`Action failed, retrying (${i + 1}/${retries})...`, { error: e.message });
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
      }
    }
    throw lastError;
  }

  /**
   * Polls an async function until a condition is met or timeout is reached.
   */
  async pollUntil(fn, conditionFn, timeoutMs = 15000, pollIntervalMs = 1000) {
    const startTime = Date.now();
    while (Date.now() - startTime < timeoutMs) {
      try {
        const result = await fn();
        if (conditionFn(result)) {
          return result;
        }
      } catch (e) {
        logger.warn('pollUntil iteration failed, retrying', { error: e.message });
      }
      await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
    }
    return null; // Timed out
  }
}

module.exports = new RetryHelper();
