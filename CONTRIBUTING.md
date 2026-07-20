# Contributing

## Setup

```bash
git clone https://github.com/sanjeev-builds/Beeceptor_playwright--Automation.git
cd Beeceptor_playwright--Automation
npm install
npx playwright install --with-deps chromium
cp .env.example .env
```

## Before opening a PR

```bash
npm run lint          # eslint . --ext .js
npx playwright test   # full suite (chromium + firefox)
```

Both must pass. The CI workflow (`.github/workflows/playwright.yml`) runs the
same checks on every push and pull request.

## Project conventions

- **Selectors live in `src/config/selectors.config.js` only.** Page objects
  resolve them via `BasePage.resolveLocator()` / `safeClick()` / `safeFill()`
  — never hardcode a raw locator string inside a page object or test.
- **Config lives in `src/config/env.config.js`, sourced from `.env`.** No
  hardcoded URLs, timeouts, or payload values in tests or page objects.
- **No fixed sleeps.** Use Playwright's auto-waiting locators or
  `src/utils/retryHelper.js` for genuinely async conditions.
- Keep page objects focused on one UI surface (see `src/pages/`); shared
  logic belongs in `src/utils/`.

See `README.md` §2 ("Architecture") for the full rationale behind these
conventions.

## Reporting issues

Open a GitHub issue with the failing scenario, your `.env` configuration
(with secrets redacted), and the relevant file(s) under `reports/` or
`logs/` if available.
