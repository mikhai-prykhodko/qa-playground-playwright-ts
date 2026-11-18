import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@fixtures';

const PAGES = ['', 'login', 'forms', 'dynamic', 'tables', 'frames', 'dialogs', 'shop', 'cart'];

test.describe('Accessibility (axe-core)', () => {
  for (const path of PAGES) {
    test(`/${path || 'home'} has no serious or critical violations`, { tag: '@a11y' }, async ({ page, ctx }) => {
      await page.goto(`${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);
      await expect(page.getByTestId('page-title')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .exclude('iframe') // third-party-like frame content is out of scope
        .analyze();

      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      const summary = serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`);
      expect(summary, summary.join('\n')).toEqual([]);
    });
  }
});
