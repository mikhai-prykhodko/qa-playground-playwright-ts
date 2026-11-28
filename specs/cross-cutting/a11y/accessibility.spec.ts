import AxeBuilder from '@axe-core/playwright';

import { SITE_PAGES } from '@data/site-pages';
import { expect, test } from '@fixtures';
import { idSuffix } from '@utils/test-id';

const PAGES = SITE_PAGES;

test.describe('Accessibility (axe-core)', () => {
  for (const path of PAGES) {
    test(
      `/${path || 'home'} has no serious or critical violations`,
      { tag: [`@A11Y-01-${idSuffix(path)}`, '@a11y'] },
      async ({ page, ctx }) => {
        await page.goto(`${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);
        await expect(page.getByTestId('page-title')).toBeVisible();

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .exclude('iframe') // third-party-like frame content is out of scope
          .analyze();

        // axe cannot decide some cases (e.g. text over an image) and asks for a human review:
        // reported as annotations, not failures
        for (const item of results.incomplete.filter((v) => v.impact === 'serious' || v.impact === 'critical')) {
          test.info().annotations.push({
            type: 'needs manual review',
            description: `${item.id}: ${item.help} (${item.nodes.length} nodes)`,
          });
        }
        await test.info().attach('axe-violations.json', {
          body: JSON.stringify(results.violations, null, 2),
          contentType: 'application/json',
        });

        const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        const summary = serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`);

        expect(summary, summary.join('\n')).toEqual([]);
      },
    );
  }

  test(
    'product page (first product in the shop) has no serious or critical violations',
    { tag: ['@A11Y-02', '@a11y'] },
    async ({ page, shopPage }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      const [id] = await shopPage.productIds();

      await shopPage.card(id).open();
      await expect(page.getByTestId('product-page')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      const summary = serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`);

      expect(summary, summary.join('\n')).toEqual([]);
    },
  );
});
