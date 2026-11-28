/**
 * Test ids: every test carries one tag like @CART-03 (area + number), so it can be run on its
 * own: `npm run t -- CART-03`. Tests generated in a loop get a readable suffix per variant
 * (@A11Y-01-cart, @WCAG-06-help), and `npm run t -- A11Y-01` runs all variants at once.
 *
 * Ids are stable: never renumber, never reuse a deleted id — they are referenced from
 * src/data/known-issues.ts, bug tickets and CI links. New tests take the next free number.
 */

/** Turns a loop value into an id suffix: '' → 'home', 'info/privacy' → 'info-privacy'. */
export function idSuffix(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'home'
  );
}
