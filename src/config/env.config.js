require('dotenv').config();

module.exports = {
  urls: {
    base: process.env.BASE_URL || 'https://beeceptor.com',
    app: process.env.APP_URL || 'https://app.beeceptor.com',
    api: 'https://api.beeceptor.com',
    endpointDomain: process.env.ENDPOINT_DOMAIN || 'free.beeceptor.com',
  },
  endpoint: {
    prefix: process.env.ENDPOINT_NAME_PREFIX || 'qa-callout',
    name: process.env.ENDPOINT_NAME || '',
    receiverPrefix: process.env.RECEIVER_ENDPOINT_NAME_PREFIX || 'qa-receiver',
    receiverName: process.env.RECEIVER_ENDPOINT_NAME || '',
  },
  credentials: {
    email: process.env.BEECEPTOR_EMAIL || '',
    password: process.env.BEECEPTOR_PASSWORD || '',
    apiKey: process.env.BEECEPTOR_API_KEY || '',
  },
  execution: {
    headless: process.env.HEADLESS === 'true',
    slowMo: parseInt(process.env.SLOW_MO || '0', 10),
    defaultTimeout: parseInt(process.env.DEFAULT_TIMEOUT || '15000', 10),
    navigationTimeout: parseInt(process.env.NAVIGATION_TIMEOUT || '30000', 10),
    actionRetryCount: parseInt(process.env.ACTION_RETRY_COUNT || '3', 10),
    workers: parseInt(process.env.WORKERS || '1', 10),
  },
  payload: {
    name: process.env.TEST_PAYLOAD_NAME || 'Beeceptor Test',
    email: process.env.TEST_PAYLOAD_EMAIL || 'test@example.com',
    source: process.env.TEST_PAYLOAD_SOURCE || 'playwright',
  },
  cleanup: {
    enabled: process.env.CLEANUP_AFTER_RUN === 'true',
    deleteEndpoints: process.env.DELETE_ENDPOINTS_ON_CLEANUP === 'true',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    toFile: process.env.LOG_TO_FILE === 'true',
  },
  paths: {
    reports: 'reports',
  },
};
