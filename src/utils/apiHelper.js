const config = require('../config/env.config');
const logger = require('./logger');

class ApiHelper {
  /**
   * Beeceptor's Management API expects the raw key as the Authorization
   * value (not a "Bearer <key>" scheme).
   */
  _authHeaders() {
    return { 'Authorization': config.credentials.apiKey };
  }

  /**
   * Triggers the configured endpoint via plain HTTP request.
   */
  async triggerEndpoint(request, endpointUrl, triggerPath, payload) {
    logger.info('Triggering API request', { endpointUrl, triggerPath });
    
    const response = await request.post(`${endpointUrl}${triggerPath}`, {
      data: payload,
    });

    return {
      status: response.status(),
      ok: response.ok(),
      body: await response.text().catch(() => null),
    };
  }

  /**
   * Management API: Check if request exists in history.
   * Degrades gracefully if no API key is provided.
   */
  async findRequestInHistory(request, endpointName, path) {
    if (!config.credentials.apiKey) {
      logger.info('Skipping Management API verification (no API key configured)');
      return null;
    }

    logger.info('Verifying via Management API', { endpointName, path });
    const url = `${config.urls.api}/v2/endpoints/${endpointName}/requests`;
    
    try {
      const response = await request.get(url, {
        headers: this._authHeaders(),
      });
      
      if (!response.ok()) {
        logger.warn(`Management API returned status ${response.status()} when fetching history`);
        return null;
      }

      const data = await response.json();
      // Ensure data format matches Beeceptor's actual API response
      const requests = Array.isArray(data) ? data : (data.requests || []);
      return requests.find(req => req.path === path || req.requestPath === path) || null;
    } catch (e) {
      logger.warn('Failed to fetch from Management API', { error: e.message });
      return null;
    }
  }

  /**
   * Management API: Delete all rules for an endpoint.
   */
  async deleteAllRules(request, endpointName) {
    if (!config.credentials.apiKey) return false;
    
    logger.info('Deleting rules via Management API', { endpointName });
    const url = `${config.urls.api}/v2/endpoints/${endpointName}/rules`;
    
    try {
      const response = await request.delete(url, {
        headers: this._authHeaders(),
      });
      return response.ok();
    } catch (e) {
      logger.warn('Failed to delete rules via Management API', { error: e.message });
      return false;
    }
  }

  /**
   * Management API: Delete the endpoint itself (Undocumented operation fallback).
   */
  async deleteEndpoint(request, endpointName) {
    if (!config.credentials.apiKey) return false;

    logger.info('Hard-deleting endpoint via Management API', { endpointName });
    const url = `${config.urls.api}/v2/endpoints/${endpointName}`;
    
    try {
      const response = await request.delete(url, {
        headers: this._authHeaders(),
      });
      return response.ok();
    } catch (e) {
      logger.warn('Failed to delete endpoint (possibly undocumented/unsupported)', { error: e.message });
      return false;
    }
  }
}

module.exports = new ApiHelper();
