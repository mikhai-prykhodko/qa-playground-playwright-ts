/**
 * Known issues: real bugs in the app that the tests found and that are not fixed yet.
 *
 * The tests themselves know nothing about these bugs — they check correct behaviour and fail.
 * This registry links bug tickets to test ids (see src/utils/test-id.ts), so it says WHICH
 * failures are already known:
 *   - in the main run, the matching test is marked as an EXPECTED failure (test.fail) and
 *     annotated with the bug, so the pipeline stays green while the evidence stays in the report;
 *   - with KNOWN_ISSUES=report the markers are off and the tests fail for real (bug report run);
 *   - when a bug is fixed, its test passes "unexpectedly" and turns red → remove the entry.
 *
 * Scope entries to the projects (markets/browsers) where the bug actually exists, so the same
 * test must still PASS everywhere else.
 */
export interface KnownIssue {
  /** Ticket id */
  id: string;
  description: string;
  /** Ids of the affected tests (their @tag without "@"), e.g. 'CART-01' or 'A11Y-01-help'. */
  tests: string[];
  /** Playwright projects where the bug shows (e.g. "at-de"). Omit = every project the test runs in. */
  projects?: string[];
  /** Operating systems where the bug shows (e.g. ['linux'] = CI only, it renders fine on macOS). Omit = all. */
  platforms?: NodeJS.Platform[];
  /** Link to the bug ticket */
  url?: string;
}

const CH = ['ch-de', 'ch-fr', 'ch-it'];
const CH_DE_ALL_BROWSERS = ['ch-de', 'firefox', 'webkit'];

export const KNOWN_ISSUES: KnownIssue[] = [
  // ── Functional bugs ─────────────────────────────────────────────────────────────────────────
  {
    id: 'QA-1',
    description: 'Austria: the cart charges 19% VAT instead of 20%',
    tests: ['CART-01'],
    projects: ['at-de'],
  },
  {
    id: 'QA-2',
    description: 'Germany: Klarna is missing from the payment methods',
    tests: ['CHK-01', 'E2E-09', 'NAV-03', 'LOC-23'],
    projects: ['de-de'],
  },
  {
    id: 'QA-3',
    description: 'Switzerland: free shipping starts above the threshold instead of at it (> instead of >=)',
    tests: ['CART-04'],
    projects: [...CH, 'firefox', 'webkit'],
  },
  {
    id: 'QA-4',
    description: 'UK: order numbers use the region "GB" instead of the market code "UK"',
    tests: ['E2E-09', 'E2E-11'],
    projects: ['uk-en'],
  },
  {
    id: 'QA-5',
    description: 'UK: lower-case postcodes (e.g. "sw1a 1aa") are rejected',
    tests: ['FORM-03'],
    projects: ['uk-en'],
  },
  {
    id: 'QA-6',
    description: 'French cart: "Continue shopping" button is not translated',
    tests: ['I18N-15-cart'],
    projects: ['ch-fr'],
  },
  {
    id: 'QA-7',
    description: 'Italian pages format dates in US format (MM/DD/YYYY)',
    tests: ['I18N-03'],
    projects: ['ch-it'],
  },
  {
    id: 'QA-8',
    description: 'Logging out empties the cart',
    tests: ['E2E-03', 'E2E-06'],
    projects: CH_DE_ALL_BROWSERS,
  },
  {
    id: 'QA-9',
    description: 'Order confirmation sentence is missing the order number',
    tests: ['CHK-04'],
    projects: CH_DE_ALL_BROWSERS,
  },
  {
    id: 'QA-17',
    description:
      'Switzerland: at 1024px the header breaks into two rows, the search jumps to the right (three language buttons + long labels; German already below 1100px)',
    tests: ['I18N-12'],
    projects: [...CH, 'firefox', 'webkit'],
  },
  {
    id: 'QA-18',
    description:
      'Registration form scrolls horizontally by 66px at 320px width on Linux (wider fonts than macOS) — WCAG 1.4.10',
    tests: ['WCAG-11-forms'],
    projects: CH_DE_ALL_BROWSERS,
    platforms: ['linux'],
  },

  // ── Accessibility ───────────────────────────────────────────────────────────────────────────
  // The a11y specs run in ch-de, firefox and webkit; the issues show in all of them.
  {
    id: 'QA-10',
    description:
      'Help center: low-contrast hint text, FAQ questions are mouse-only divs, h2→h5 jump, "Click here" links',
    tests: ['A11Y-01-help', 'WCAG-05-help', 'WCAG-06-help', 'WCAG-07-help'],
  },
  {
    id: 'QA-11',
    description:
      'Contact form: placeholder-only name field, unlabelled topic select, "Phone *" not required, no autocomplete on e-mail, decorative image announced',
    tests: ['A11Y-01-contact', 'WCAG-01-contact', 'WCAG-02-contact', 'WCAG-03-contact', 'WCAG-04-contact'],
  },
  {
    id: 'QA-12',
    description:
      'Campaign page: carousel cannot be paused, animation ignores reduced motion, unnamed social links, tiny share buttons, new tab without warning, fixed-width banner',
    tests: ['A11Y-01-campaign', 'WCAG-08-campaign', 'WCAG-09-campaign', 'WCAG-10-campaign', 'WCAG-11-campaign'],
  },
  {
    id: 'QA-13',
    description: 'Legacy form: fields and select without labels, no autocomplete on the name field',
    tests: ['A11Y-01-legacy', 'WCAG-02-legacy'],
  },
  {
    id: 'QA-14',
    description:
      'Registration form: fields marked * are not required for assistive tech, personal-data fields lack autocomplete',
    tests: ['WCAG-02-forms', 'WCAG-03-forms'],
  },
  {
    id: 'QA-15',
    description: 'Dynamic page: live price ticker updates every second and cannot be paused',
    tests: ['WCAG-09-dynamic'],
  },
  {
    id: 'QA-16',
    description: 'Tables: the filter field has only a placeholder, no label',
    tests: ['WCAG-01-tables'],
  },
];
