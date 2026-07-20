


# Beeceptor HTTP Callout — Playwright Automation Framework

[![Playwright Tests](https://github.com/sanjeev-builds/Beeceptor_playwright--Automation/actions/workflows/playwright.yml/badge.svg)](https://github.com/sanjeev-builds/Beeceptor_playwright--Automation/actions/workflows/playwright.yml)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An end-to-end Playwright automation framework (JavaScript / Node.js) that validates
Beeceptor's **HTTP Callout (Proxy Rule)** feature — endpoint creation, rule
configuration, trigger, verification, and cleanup — built as a hiring
assignment submission for the **Software Developer Intern** role at Beeceptor.

> Reference: [Beeceptor HTTP Callout Rule docs](https://beeceptor.com/docs/proxy-rule-http-callout/)

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Folder Structure](#3-folder-structure)
4. [Installation](#4-installation)
5. [Configuration](#5-configuration)
6. [Execution Commands](#6-execution-commands)
7. [Reporting](#7-reporting)
8. [Troubleshooting](#8-troubleshooting)
9. [Assumptions](#9-assumptions)
10. [GitHub Repository Setup](#10-github-repository-setup)
11. [Screenshots](#11-screenshots)

---

## 1. Project Overview

The test suite performs a full, self-contained workflow:

1. Opens the Beeceptor homepage.
2. Creates one mock endpoint purely within Beeceptor's own ecosystem, which
   plays **both roles**: it's where the HTTP Callout rule lives (primary)
   and the callout's outbound target, on a different path (receiver). Using
   a second path on the same Beeceptor endpoint instead of a third-party
   webhook service (e.g. webhook.site) — or a second Beeceptor endpoint —
   keeps the framework dependency-free, fully reproducible in CI, and avoids
   Beeceptor's anonymous endpoint-creation rate limit.
3. Configures a synchronous HTTP Callout rule on the endpoint that forwards
   incoming requests on the trigger path to a different path on the same
   endpoint, using Beeceptor's `oReqBody` template helpers to build a
   realistic, dynamic payload.
4. Triggers the rule via Playwright's `APIRequestContext` with a JSON payload.
5. Verifies the callout executed successfully using **three independent
   signals**: the trigger response status, the live dashboard request log,
   and (optionally) Beeceptor's Management API request history.
6. Captures evidence — screenshots, structured logs, and a JSON snapshot of
   the request/response details.
7. Cleans up every rule and endpoint created during the run.
8. Emits an HTML report plus a machine-readable execution summary.

---

## 2. Architecture

**Pattern:** Page Object Model (POM), configuration-driven, layered verification.

```
┌─────────────────────────────┐
│           tests/            │  Test scenarios (Playwright Test Runner)
├─────────────────────────────┤
│          fixtures/          │  Custom test fixture: injects POMs,
│                              │  handles failure screenshots, global setup
├─────────────────────────────┤
│           pages/            │  Page Object Model — one class per UI surface
├─────────────────────────────┤
│           utils/            │  Logger, API helper, retry helper,
│                              │  test-data generator, cleanup manager
├─────────────────────────────┤
│          config/            │  Environment config + centralized selectors
└─────────────────────────────┘
```

Design principles applied:

- **Configuration-driven** — every URL, timeout, payload value, and
  endpoint-naming rule lives in `src/config/env.config.js`, sourced from `.env`.
  Nothing is hardcoded in test or page files.
- **Centralized, resilient locators** — `src/config/selectors.config.js` holds
  every selector as an *ordered list of candidate strategies* (role/text
  based first, CSS/data-test as fallback). `BasePage.resolveLocator()`
  picks whichever candidate matches the live DOM, so small markup changes
  on Beeceptor's side don't break every page object at once — only the
  candidate list needs a one-line update.
- **No hardcoded sleeps** — waits are done via Playwright's built-in
  auto-waiting locators, `waitForLoadState`, `waitForURL`, and a generic
  `retry()` poller (`src/utils/retryHelper.js`) for genuinely async conditions
  (e.g. "has the request log updated yet?").
- **Layered verification** — the test doesn't rely on a single fragile
  assertion. It checks (a) the synchronous trigger response status, (b) the
  dashboard's live request log, and (c) the Management API's request
  history (when an API key is configured), and passes if *any* signal
  confirms the callout executed — a realistic strategy for an eventually-
  consistent, UI-heavy system under CI conditions.
- **Guaranteed cleanup** — rule/endpoint teardown runs inside a `finally`
  block, so it executes whether the test passes or fails.

---

## 3. Folder Structure

```
beeceptor-playwright-automation/
├── .github/
│   └── workflows/
│       └── playwright.yml    # CI: lint + full suite on push/PR
├── src/
│   ├── config/
│   │   ├── env.config.js         # Central environment/config loader
│   │   └── selectors.config.js   # Every locator, in one place
│   ├── pages/
│   │   ├── BasePage.js           # Shared locator-resolution, screenshot, wait helpers
│   │   ├── HomePage.js           # beeceptor.com — create/reuse endpoint
│   │   ├── DashboardPage.js      # app.beeceptor.com/console/<endpoint>
│   │   └── MockRulesPage.js      # HTTP Callout rule creation + cleanup
│   ├── utils/
│   │   ├── logger.js             # Console + file logger with semantic helpers
│   │   ├── testDataGenerator.js  # Unique endpoint names + trigger payload
│   │   ├── apiHelper.js          # APIRequestContext trigger + Management API calls
│   │   ├── retryHelper.js        # Generic async retry/poll helper
│   │   └── cleanupManager.js     # Orchestrates UI + API teardown
│   └── fixtures/
│       ├── baseTest.js           # Extended `test` with POM fixtures + failure capture
│       └── globalSetup.js        # Optional login (only if credentials configured)
├── tests/
│   └── http-callout.spec.js  # Main end-to-end scenario
├── screenshots/               # Evidence captured during runs (gitignored contents)
├── logs/                      # Structured run logs (gitignored contents)
├── reports/                   # HTML report, JSON results, execution summary
├── .env.example
├── .gitignore
├── CONTRIBUTING.md
├── LICENSE
├── package.json
├── playwright.config.js
└── README.md
```

---

## 4. Installation

Requires **Node.js ≥ 18**.

```bash
git clone https://github.com/sanjeev-builds/Beeceptor_playwright--Automation.git
cd Beeceptor_playwright--Automation
npm install
npx playwright install --with-deps chromium
```

---

## 5. Configuration

```bash
cp .env.example .env
```

All variables are documented inline in `.env.example`. Key ones:

| Variable | Purpose | Default |
|---|---|---|
| `BASE_URL` | Beeceptor marketing site | `https://beeceptor.com` |
| `APP_URL` | Beeceptor console/app domain | `https://app.beeceptor.com` |
| `ENDPOINT_NAME_PREFIX` | Prefix for auto-generated primary endpoint names | `qa-callout` |
| `ENDPOINT_NAME` | Set to reuse a specific existing endpoint instead of creating a new one | *(blank = always create new)* |
| `BEECEPTOR_EMAIL` / `BEECEPTOR_PASSWORD` | Optional — enables persistent (non-anonymous) endpoints | *(blank = anonymous mode)* |
| `BEECEPTOR_API_KEY` | Optional — enables deep verification/cleanup via the Management API v2 | *(blank = UI-only verification)* |
| `HEADLESS` | Run browser headless | `true` |
| `CLEANUP_AFTER_RUN` | Whether to tear down created rules/endpoints | `true` |
| `DELETE_ENDPOINTS_ON_CLEANUP` | Hard-delete endpoints (requires API key) vs. just clearing rules | `false` |

The framework runs **fully anonymously by default** — no Beeceptor account
is required. Providing `BEECEPTOR_EMAIL`/`BEECEPTOR_PASSWORD` and/or
`BEECEPTOR_API_KEY` unlocks stronger reuse and verification guarantees but
is entirely optional.

---

## 6. Execution Commands

```bash
npx playwright test                    # headless, all projects (Chromium + Firefox)
npm run test:headed                    # headed / visible browser
npm run test:debug                     # Playwright Inspector, step through
npm run test:ui                        # Playwright's interactive UI mode
npm run test:chromium                  # Chromium only
npm run test:trace                     # force trace capture even on pass
npm run clean                          # standalone cleanup sweep (Management API)
```

---

## 7. Reporting

- **HTML report:** generated at `reports/html-report/index.html` after every
  run. View it with:
  ```bash
  npm run report
  ```
- **JSON results:** `reports/results.json` (raw Playwright Test Runner output).
- **Execution summary:** `reports/execution-summary.json` — a
  human-and-machine-readable snapshot written at the end of every run
  (Step 10 of the workflow), including endpoint URLs, the payload used,
  every verification signal's individual result, and cleanup outcome.
- **Screenshots:** `screenshots/`, timestamped per step, plus a
  `FAILURE-*` screenshot on any assertion or step failure.
- **Structured logs:** `logs/run-<timestamp>.log` — every workflow step
  (endpoint creation, rule creation, trigger, verification, cleanup) logged
  with timestamps and structured metadata.
- **Traces/videos:** captured automatically on failure/retry
  (`reports/test-results/`), viewable with `npx playwright show-trace`.

---

## 8. Troubleshooting

**A selector didn't match / a step timed out on the live site.**
Beeceptor's UI can change over time. Every locator lives in
`src/config/selectors.config.js` as an ordered list of candidate strategies —
add or reorder a candidate there rather than touching any page object.
`npm run codegen` opens Playwright's codegen against beeceptor.com so you
can quickly capture the current selector for any element.

**The dashboard didn't redirect after "Create Endpoint".**
`HomePage.createEndpoint()` waits for a URL matching
`app.beeceptor.com/.../console/` but treats a timeout here as non-fatal —
downstream steps still verify the endpoint is reachable independently.
Increase `NAVIGATION_TIMEOUT` in `.env` if your network is slow.

**Verification fails even though the callout looks correct in the UI.**
Verification intentionally checks three independent signals (trigger
response, dashboard log, Management API). If the UI-based signal is
flaky in your environment, set `BEECEPTOR_API_KEY` to enable the more
deterministic Management API cross-check.

**Cleanup didn't remove the endpoints themselves, only the rules.**
This is intentional by default — anonymous, free Beeceptor endpoints
expire automatically. Set `DELETE_ENDPOINTS_ON_CLEANUP=true` **and**
`BEECEPTOR_API_KEY` to hard-delete endpoints via the Management API.

**Running in CI.**
Set `HEADLESS=true` (default), provide secrets as environment variables
(never commit `.env`), and run `npx playwright install --with-deps
chromium` in your pipeline before `npx playwright test`.

---

## 9. Assumptions

1. Selector candidates in `src/config/selectors.config.js` are based on
   Beeceptor's public documentation, screenshots, and product conventions
   at the time of writing, since this framework was built without
   interactive access to the live authenticated dashboard. They are
   intentionally layered (role/text-first, CSS/data-test fallback) and
   centralized so they're a one-line fix if any candidate needs
   adjustment after a first real run — see **Troubleshooting** above.
2. The HTTP Callout rule is configured for **synchronous** behavior
   ("Wait for Callout Response") so the trigger request's own response
   directly reflects the callout's success/failure, giving the test a
   deterministic primary signal independent of UI timing.
3. A second path on the *same* Beeceptor endpoint is used as the callout's
   target instead of an external webhook-testing service (or a second
   Beeceptor endpoint), keeping the framework fully self-contained and free
   of third-party dependencies or Beeceptor's anonymous endpoint-creation
   rate limit.
4. The framework defaults to **anonymous** Beeceptor usage (no account
   required) since that's the lowest-friction path for any reviewer to
   run this project immediately after cloning it. Account-based features
   (persistent endpoint reuse, Management API verification/cleanup) are
   fully wired but strictly opt-in via `.env`.
5. "Cleanup" for anonymous endpoints removes all created mock rules (the
   test data that matters functionally); the ephemeral endpoints
   themselves are left to Beeceptor's normal expiry policy unless a
   Management API key explicitly enables hard deletion.

---

## 10. GitHub Repository Setup

```bash
git clone https://github.com/sanjeev-builds/Beeceptor_playwright--Automation.git
cd Beeceptor_playwright--Automation
npm install
npx playwright install --with-deps chromium
```

`.gitignore` already excludes `node_modules/`, `.env`, generated reports,
screenshots, logs, and Playwright's trace/auth artifacts, so the repo stays
clean for review.

---

## 11. Screenshots

Evidence captured automatically during a run (full-page screenshots, saved
under `screenshots/` locally and gitignored — the ones below are curated
copies checked into `docs/screenshots/` for the README).

| Beeceptor homepage | Mock Rules panel |
|---|---|
| ![Beeceptor homepage](docs/screenshots/homepage.png) | ![Mock Rules panel](docs/screenshots/mock-rules-panel.png) |

**Dashboard request log — trigger verification**

![Request log detail](docs/screenshots/request-log-verification.png)

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, project conventions, and
the checks a PR needs to pass (CI runs the same `npm run lint` and
`npx playwright test` on every push).

## License

[MIT](LICENSE)
