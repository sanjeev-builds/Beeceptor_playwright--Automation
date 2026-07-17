module.exports = {
  login: {
    emailInput: [
      { type: 'label', value: 'Email' },
      { type: 'css', value: 'input[type="email"]' },
      { type: 'css', value: '[name="email"]' },
    ],
    passwordInput: [
      { type: 'label', value: 'Password' },
      { type: 'css', value: 'input[type="password"]' },
      { type: 'css', value: '[name="password"]' },
    ],
    loginButton: [
      { type: 'role', role: 'button', value: 'Login' },
      { type: 'css', value: 'button[type="submit"]' },
    ],
  },
  home: {
    endpointInput: [
      { type: 'css', value: 'input[placeholder*="endpoint"]' },
      { type: 'css', value: '#endpoint' },
    ],
    createEndpointButton: [
      { type: 'role', role: 'button', value: 'Create Endpoint' },
      { type: 'css', value: '#create-endpoint-btn' },
    ],
  },
  dashboard: {
    mockRulesLink: [
      { type: 'css', value: 'a[data-bs-target=".allRules"]' },
      { type: 'text', value: 'Mock Rules' },
      { type: 'css', value: '[href$="/rules"]' },
    ],
    // The live event feed. Verified against the real DOM: each incoming
    // request renders as a `.event-row` containing an `.event-header` with
    // a `<code title="/path">` element. Beeceptor pushes these in real time
    // to an already-open dashboard tab — a fresh page load/reload does NOT
    // replay history for anonymous endpoints, so the page must be opened and
    // watching *before* the request is triggered, not after.
    requestLogRows: [
      { type: 'css', value: '.event-row:visible' },
    ],
    requestLogRowByPath: (path) => [
      { type: 'text', value: path },
    ],
    cookieAcceptButton: [
      { type: 'css', value: '.accept-cookies' },
    ],
    onboardingSkipLink: [
      { type: 'text', value: "I'll explore myself!" },
    ],
  },
  mockRules: {
    newRuleDropdown: [
      { type: 'css', value: '.dropdown-toggle' },
      { type: 'css', value: 'button.dropdown-toggle' }
    ],
    newCalloutRuleOption: [
      { type: 'text', value: 'New Callout Rule' },
      { type: 'text', value: 'Callout Rule' }
    ],
    ruleTypeDropdown: [
      { type: 'label', value: 'Rule Type' },
      { type: 'css', value: 'select[name="ruleType"]' },
    ],
    triggerPathInput: [
      { type: 'css', value: 'input.v2-path-input:visible' },
      { type: 'css', value: 'input[name="path"]:visible' },
      { type: 'css', value: 'input[placeholder*="path"]:visible' },
    ],
    calloutTargetUrlInput: [
      { type: 'css', value: 'input#targetEndpoint:visible' },
      { type: 'css', value: 'input[name="targetEndpoint"]:visible' },
      { type: 'css', value: 'input[name="targetUrl"]:visible' },
    ],
    // Note: Beeceptor's DOM also contains a dead, always-`display:none` legacy
    // rule-editor template (`#oneTransform`) with a `select[name="tranform"]`
    // and generic `<textarea>`s of its own. Candidates here MUST resolve only
    // to the live "v2" editor, and must be `:visible`-scoped — resolveLocator()
    // combines candidates with `.or()` and `.first()` picks by DOM order, not
    // list priority, so an unscoped candidate can silently match the hidden
    // legacy element instead of the real one.
    configurePayloadDropdown: [
      { type: 'css', value: 'label:text-is("Configure payload") + select:visible' },
      { type: 'css', value: 'select[name="tranform"]:visible' },
    ],
    bodyTemplateInput: [
      { type: 'css', value: 'textarea.v2-res-body:visible' },
      { type: 'css', value: 'textarea[name="body"]:visible' },
      { type: 'css', value: 'textarea:visible' },
    ],
    saveRuleButton: [
      { type: 'role', role: 'button', value: 'Save Rule' },
      { type: 'role', role: 'button', value: 'Save' },
      { type: 'css', value: '.save-rule-btn' },
    ],
    deleteAllRulesButton: [
      { type: 'role', role: 'button', value: 'Delete All Rules' },
      { type: 'text', value: 'Clear All' },
      { type: 'css', value: '.delete-all-btn' },
    ],
    confirmDeleteButton: [
      { type: 'role', role: 'button', value: 'Confirm' },
      { type: 'role', role: 'button', value: 'Yes' },
      { type: 'css', value: '.confirm-btn' },
    ],
  },
};
