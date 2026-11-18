import { test, expect } from '@fixtures';

const PAGES = ['', 'login', 'forms', 'dynamic', 'tables', 'frames', 'dialogs', 'shop', 'cart'];

test.describe('Translations', { tag: '@market' }, () => {
  test('no page shows raw keys or unresolved placeholders', async ({ page, ctx }) => {
    for (const path of PAGES) {
      await page.goto(`${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);
      await expect(page.getByTestId('page-title')).toBeVisible();

      const text = await page.locator('main').innerText();
      // e.g. "forms.title" or "{count}"
      expect(text, `page /${path}`).not.toMatch(/\b(nav|forms|tables|dialogs|shop|cart|checkout|error)\.[a-z]+\b/);
      expect(text, `page /${path}`).not.toMatch(/\{\w+\}/);
    }
  });

  test('every language of the market is selectable', async ({ homePage, page, ctx }) => {
    test.skip(ctx.data.languages.length < 2, `${ctx.market} has a single language`);

    await homePage.open();
    for (const lang of ctx.data.languages) {
      await homePage.header.switchLanguage(lang);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page).toHaveURL(new RegExp(`/${ctx.market}/${lang}$`));
    }
  });
});
