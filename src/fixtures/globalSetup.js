const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const config = require('../config/env.config');
const selectors = require('../config/selectors.config');
const { buildStrategy } = require('../utils/locatorStrategy');

/**
 * Global setup function to handle authentication if credentials are provided.
 * Writes browser state to `.auth/user.json` so tests can skip login.
 */
async function globalSetup() {
  if (!config.credentials.email || !config.credentials.password) {
    console.log('No Beeceptor credentials provided in .env, running anonymously.');
    return;
  }

  const authDir = path.resolve(process.cwd(), '.auth');
  if (!fs.existsSync(authDir)) fs.mkdirSync(authDir, { recursive: true });
  const authFile = path.join(authDir, 'user.json');

  console.log(`Authenticating as ${config.credentials.email}...`);
  const browser = await chromium.launch({ headless: config.execution.headless });
  const page = await browser.newPage();

  try {
    await page.goto(`${config.urls.app}/login`);
    
    // Resolve login locators safely (mimicking BasePage logic for global setup context)
    const emailLoc = buildStrategy(page, selectors.login.emailInput[0])
      .or(buildStrategy(page, selectors.login.emailInput[1]));
    const passLoc = buildStrategy(page, selectors.login.passwordInput[0])
      .or(buildStrategy(page, selectors.login.passwordInput[1]));
    const btnLoc = buildStrategy(page, selectors.login.loginButton[0])
      .or(buildStrategy(page, selectors.login.loginButton[1]));

    await emailLoc.first().fill(config.credentials.email);
    await passLoc.first().fill(config.credentials.password);
    await btnLoc.first().click();

    // Wait for redirect to dashboard/console to ensure successful login
    await page.waitForURL('**/console**', { timeout: 15000 });

    // Save state
    await page.context().storageState({ path: authFile });
    console.log('Authentication successful, session saved.');
  } catch (e) {
    console.error('Global setup authentication failed:', e.message);
    // Credentials were explicitly provided, so a login failure here means
    // tests would otherwise run anonymously without anyone noticing —
    // fail the run loudly instead of masking a broken login flow.
    throw e;
  } finally {
    await browser.close();
  }
}

module.exports = globalSetup;
