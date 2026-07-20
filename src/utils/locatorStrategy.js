/**
 * Resolves a single selector candidate ({ type, value[, role] }) into a
 * Playwright locator. Shared by BasePage (per-page-object resolution) and
 * globalSetup (raw-page resolution before any POM exists).
 */
function buildStrategy(page, candidate) {
  switch (candidate.type) {
    case 'role':
      return page.getByRole(candidate.role, { name: candidate.value });
    case 'label':
      return page.getByLabel(candidate.value);
    case 'text':
      return page.getByText(candidate.value);
    case 'testId':
      return page.getByTestId(candidate.value);
    case 'css':
    default:
      return page.locator(candidate.value);
  }
}

module.exports = { buildStrategy };
