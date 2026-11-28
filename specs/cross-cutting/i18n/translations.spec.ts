import { expect, test } from '@fixtures';

const PAGES = ['', 'login', 'forms', 'dynamic', 'tables', 'frames', 'dialogs', 'shop', 'cart'];

test.describe('Translations', { tag: '@market' }, () => {
  test('no page shows raw keys or unresolved placeholders', { tag: '@I18N-13' }, async ({ page, ctx }) => {
    for (const path of PAGES) {
      await test.step(`/${path || 'home'}: no "forms.title" keys, no "{count}" placeholders`, async () => {
        await page.goto(`${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);
        await expect(page.getByTestId('page-title')).toBeVisible();

        const text = await page.locator('main').innerText();

        expect(text, `page /${path}`).not.toMatch(
          /\b(nav|forms|tables|dialogs|shop|cart|checkout|error|product|spec|color|review|badge|category|minicart|search|footer|info)\.[a-z]+\b/,
        );
        expect(text, `page /${path}`).not.toMatch(/\{\w+\}/);
      });
    }
  });

  test('every language of the market is selectable', { tag: '@I18N-14' }, async ({ homePage, page, ctx }) => {
    test.skip(ctx.data.languages.length < 2, `${ctx.market} has a single language`);

    await homePage.open();
    for (const lang of ctx.data.languages) {
      await test.step(`${lang.toUpperCase()}: the page language and URL follow`, async () => {
        await homePage.header.switchLanguage(lang);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(page).toHaveURL(new RegExp(`/${ctx.market}/${lang}$`));
      });
    }
  });
});
