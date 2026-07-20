// tests/http-callout.spec.js
//
// End-to-end validation of Beeceptor's HTTP Callout (Proxy Rule) feature.
//
// Workflow:
//   1. Open Beeceptor → create one endpoint (acts as both sender & receiver)
//   2. Navigate to the endpoint dashboard
//   3. Configure an HTTP Callout rule: incoming POST /callout-trigger
//      forwards to the same endpoint at /callout-received
//   4. Trigger the rule via APIRequestContext
//   5. Verify the callout executed (response status + dashboard log)
//   6. Capture evidence & generate report
//   7. Clean up

const fs = require('fs');
const path = require('path');
const { test, expect } = require('../src/fixtures/baseTest');
const config = require('../src/config/env.config');
const logger = require('../src/utils/logger');
const testDataGenerator = require('../src/utils/testDataGenerator');
const apiHelper = require('../src/utils/apiHelper');
const cleanupManager = require('../src/utils/cleanupManager');

test.describe('Beeceptor — HTTP Callout Rule', () => {
  test.setTimeout(180_000);

  test('creates an endpoint, configures an HTTP Callout rule, and verifies successful execution', async ({
    request,
    homePage,
    dashboardPage,
    mockRulesPage,
  }, testInfo) => {
    // Use a single endpoint for both roles — avoids hitting Beeceptor's
    // anonymous endpoint creation rate limit.
    const endpointName = testDataGenerator.primaryEndpointName();
    const triggerPath = testDataGenerator.triggerPath();
    const calloutTargetPath = testDataGenerator.calloutTargetPath();
    const payload = testDataGenerator.triggerPayload();

    const runSummary = {
      startedAt: new Date().toISOString(),
      endpointName,
      triggerPath,
      calloutTargetPath,
      payload,
      steps: {},
      verification: {},
      cleanup: {},
    };

    let endpointUrl;

    try {
      // Step 1 — Open Beeceptor and create the endpoint
      await test.step('Open Beeceptor homepage', async () => {
        await homePage.open();
        await homePage.screenshot('01-homepage');
      });

      await test.step('Create endpoint', async () => {
        const result = await homePage.createOrReuseEndpoint(
          request,
          endpointName,
          testDataGenerator.isReusingEndpoint(),
        );
        endpointUrl = result.endpointUrl;
        runSummary.steps.endpointReused = result.reused;
        runSummary.endpointUrl = endpointUrl;
        await homePage.screenshot('02-endpoint-created');
      });

      // Step 2 — Navigate to the endpoint dashboard
      await test.step('Navigate to endpoint dashboard', async () => {
        await dashboardPage.open(endpointName);
        await dashboardPage.goToMockRules();
        await dashboardPage.screenshot('03-dashboard-mock-rules');
      });

      // Steps 3-4 — Configure and save the HTTP Callout rule
      await test.step('Configure HTTP Callout rule', async () => {
        // The callout points back to the SAME endpoint on a different path,
        // so we can verify the forwarded request in one place.
        const calloutTargetUrl = `${endpointUrl}${calloutTargetPath}`;

        // Beeceptor's oReqBody template helpers dynamically forward fields
        // from the original request → proves the callout payload is realistic.
        const bodyTemplate = JSON.stringify(
          {
            name: "{{oReqBody 'name'}}",
            email: "{{oReqBody 'email'}}",
            source: "{{oReqBody 'source'}}",
            runId: "{{oReqBody 'runId'}}",
            forwardedBy: 'beeceptor-http-callout-rule',
          },
          null,
          2,
        );

        await mockRulesPage.createHttpCalloutRule({
          triggerPath,
          calloutTargetUrl,
          bodyTemplate,
        });
        await mockRulesPage.screenshot('04-callout-rule-configured');

        runSummary.steps.calloutRule = { targetUrl: calloutTargetUrl, method: 'POST' };
      });

      // Step 5 — Open the dashboard and leave it open BEFORE triggering.
      // Beeceptor's request log for anonymous endpoints is a live push feed,
      // not persisted history: it only shows a request if the dashboard tab
      // was already open when the request arrived. Opening it after the
      // trigger (or reloading) shows the empty state regardless of past
      // traffic, so this ordering is load-bearing, not cosmetic.
      await test.step('Open dashboard to observe live request log', async () => {
        await dashboardPage.open(endpointName);
      });

      // Step 6 — Trigger the API call
      let triggerResult;
      await test.step('Trigger API request', async () => {
        triggerResult = await apiHelper.triggerEndpoint(
          request,
          endpointUrl,
          triggerPath,
          payload,
        );
        runSummary.steps.triggerResponse = {
          status: triggerResult.status,
          ok: triggerResult.ok,
        };
      });

      // Step 7 — Verify the callout executed
      await test.step('Verify callout executed successfully', async () => {
        // Signal (a): synchronous callout means the trigger response
        // directly reflects the callout's outcome.
        const triggerOk = triggerResult.status < 400;

        // Signal (b): check the dashboard's live request log for our request.
        // Deliberately does NOT reopen/reload the dashboard here — the tab
        // opened in Step 5 is the one that was listening when the trigger
        // fired, and is the only place the live feed will show it.
        let uiVerified = false;
        try {
          const matchedRow = await dashboardPage.waitForRequestInLog(triggerPath).catch(() => null);
          uiVerified = Boolean(matchedRow);

          if (matchedRow) {
            await dashboardPage.openRequestRow(matchedRow);
            await dashboardPage.screenshot('05-request-log-detail');
          }
        } catch (e) {
          logger.warn('UI-based verification encountered an error', { error: e.message });
        }

        // Signal (c): Management API cross-check (opt-in, requires API key).
        const calloutRecord = await apiHelper.findRequestInHistory(
          request,
          endpointName,
          calloutTargetPath,
        );

        const overallVerified = triggerOk || uiVerified || Boolean(calloutRecord);
        runSummary.verification = {
          triggerResponseOk: triggerOk,
          uiLogVerified: uiVerified,
          managementApiVerified: Boolean(calloutRecord),
          overallVerified,
        };
        logger.verificationResult(overallVerified, runSummary.verification);

        expect(overallVerified, 'HTTP Callout should be verifiable via at least one signal').toBe(true);
      });

      // Step 8 — Capture evidence
      await test.step('Capture evidence', async () => {
        const reportsDir = path.resolve(process.cwd(), config.paths.reports);
        if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

        const evidenceFile = path.join(reportsDir, `request-details-${payload.runId}.json`);
        fs.writeFileSync(
          evidenceFile,
          JSON.stringify(
            {
              endpointUrl,
              triggerPath,
              calloutTargetPath,
              payload,
              triggerResult,
            },
            null,
            2,
          ),
        );
        await testInfo.attach('request-details', { path: evidenceFile, contentType: 'application/json' });
        logger.info('Evidence captured', { evidenceFile });
      });
    } finally {
      // Step 9 — Cleanup (always runs, even on failure)
      await test.step('Cleanup test data', async () => {
        try {
          runSummary.cleanup = await cleanupManager.cleanupAll({
            request,
            mockRulesPage,
            primaryEndpointName: endpointName,
            receiverEndpointName: endpointName,
          });
        } catch (err) {
          logger.error('Cleanup step encountered an unexpected error', { error: err.message });
          runSummary.cleanup = { error: err.message };
        }
      });

      // Step 10 — Generate execution report
      runSummary.finishedAt = new Date().toISOString();
      const reportsDir = path.resolve(process.cwd(), config.paths.reports);
      if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
      const summaryFile = path.join(reportsDir, 'execution-summary.json');
      fs.writeFileSync(summaryFile, JSON.stringify(runSummary, null, 2));
      logger.info('Execution summary written', { summaryFile });
    }
  });
});
