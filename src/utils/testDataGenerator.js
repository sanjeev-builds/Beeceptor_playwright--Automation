const config = require('../config/env.config');
const crypto = require('crypto');

class TestDataGenerator {
  constructor() {
    this.runId = crypto.randomUUID().split('-')[0];
  }

  primaryEndpointName() {
    if (config.endpoint.name) {
      return config.endpoint.name;
    }
    return `${config.endpoint.prefix}-${this.runId}`;
  }

  isReusingEndpoint() {
    return Boolean(config.endpoint.name);
  }

  triggerPath() {
    return `/callout-trigger-${this.runId}`;
  }

  calloutTargetPath() {
    return `/callout-received-${this.runId}`;
  }

  triggerPayload() {
    return {
      name: config.payload.name,
      email: config.payload.email,
      source: config.payload.source,
      runId: this.runId,
      timestamp: Date.now(),
    };
  }
}

module.exports = new TestDataGenerator();
