import type { Page } from '@playwright/test';

import { expect, test } from '@fixtures';
import { idSuffix } from '@utils/test-id';

/**
 * Long translations ("Zwischensumme", "Effacer la recherche") must not overflow controls.
 * Checks buttons, links styled as buttons, tabs, chips and badges for content wider than
 * the element. Also run with pseudo-localization, which makes every string ~30% longer.
 */
const CONTROLS = 'button, .btn, [role="tab"], .chip, .badge-chip, .nav__link, .payment-badge, th';

async function overflowing(page: Page) {
  return page.locator(CONTROLS).evaluateAll((els) =>
    els
      .filter((el) => (el as HTMLElement).checkVisibility?.() ?? true)
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map(
        (el) =>
          `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent ?? '').trim()}" (${el.scrollWidth}px > ${el.clientWidth}px)`,
      ),
  );
}

test.describe('Text fits its controls', { tag: ['@i18n', '@market'] }, () => {
  const pages = ['', 'shop', 'cart', 'forms', 'tables'];

  for (const path of pages) {
    test(`/${path || 'home'}`, { tag: `@I18N-10-${idSuffix(path)}` }, async ({ page, ctx }) => {
      await page.goto(`${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);
      await expect(page.getByTestId('page-title')).toBeVisible();
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      const overflow = await overflowing(page);

      expect(overflow, overflow.join('\n')).toEqual([]);
    });
  }

  test('product page with pseudo-localized (30% longer) text', { tag: '@I18N-11' }, async ({ page, ctx, shopPage }) => {
    test.skip(ctx.market !== 'ch' || ctx.lang !== 'de', 'Pseudo-localization is language independent');
    await shopPage.open();
    await shopPage.waitForProducts();
    const [id] = await shopPage.productIdsWithOptions();

    await page.goto(`${ctx.market}/${ctx.lang}/shop/${id}?pseudo=1`);
    await expect(page.getByTestId('buy-box')).toBeVisible();
    const overflow = await overflowing(page);

    expect(overflow, overflow.join('\n')).toEqual([]);
  });
});

/**
 * Text expansion breaks layouts, not only controls: German labels are ~30% longer than French or
 * English ones. At a common laptop width the header's brand, search and account controls must
 * still sit on one row, in every language.
 */
test.describe('Header layout with long translations', { tag: ['@i18n', '@market'] }, () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test.beforeEach(async ({ page, ctx }) => {
    await page.goto(`${ctx.market}/${ctx.lang}`);
    await expect(page.getByTestId('page-title')).toBeVisible();
  });

  test('brand, search and account controls stay on one row at 1024px', { tag: '@I18N-12' }, async ({ homePage }) => {
    const { header } = homePage;
    const row = await header.brand.boundingBox();

    if (!row) throw new Error('The brand is not visible');

    const parts = {
      search: header.search.root,
      'market selector': header.marketSelect,
      'login link': header.loginLink,
    };
    const wrapped: string[] = [];

    for (const [name, part] of Object.entries(parts)) {
      const box = await part.boundingBox();
      const middle = box ? box.y + box.height / 2 : -1;

      if (middle < row.y || middle > row.y + row.height)
        wrapped.push(
          `${name} wrapped to another row (middle at y=${Math.round(middle)}, row is y=${Math.round(row.y)}–${Math.round(row.y + row.height)})`,
        );
    }
    expect(wrapped, wrapped.join('\n')).toEqual([]);
  });
});
