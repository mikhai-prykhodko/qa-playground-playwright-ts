import { SITE_PAGES } from '@data/site-pages';
import { expect, test } from '@fixtures';
import { CHECK_ENV, runWcagCheck, WCAG_CHECKS, type WcagCheck } from '@utils/a11y-checks';
import { idSuffix } from '@utils/test-id';

/**
 * Page-wide WCAG checks that axe-core does not cover, on EVERY page of the site.
 * The checks know nothing about the pages: whatever fails here is a real accessibility problem
 * (known ones are listed in src/data/known-issues.ts and reported as expected failures).
 */
const pages = [...SITE_PAGES, 'product'];

for (const path of pages) {
  test.describe(`WCAG checks /${path || 'home'}`, { tag: '@a11y' }, () => {
    for (const check of Object.keys(WCAG_CHECKS) as WcagCheck[]) {
      test(
        `${WCAG_CHECKS[check].title} (WCAG ${WCAG_CHECKS[check].wcag})`,
        { tag: `@${WCAG_CHECKS[check].id}-${idSuffix(path)}` },
        async ({ page, ctx, shopPage }) => {
          const env = CHECK_ENV[check];

          if (env?.reducedMotion) await page.emulateMedia({ reducedMotion: env.reducedMotion });

          if (env?.viewport) await page.setViewportSize(env.viewport);

          if (path === 'product') {
            await shopPage.open();
            await shopPage.waitForProducts();
            await shopPage.card((await shopPage.productIds())[0]).open();
          } else {
            await page.goto(`${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);
          }

          await expect(page.getByTestId('page-title')).toBeVisible();
          await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);

          const problems = await runWcagCheck(check, page, page.getByRole('main'));

          expect(problems, problems.join('\n')).toEqual([]);
        },
      );
    }
  });
}
