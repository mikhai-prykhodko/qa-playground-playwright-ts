import { expect, test } from '@fixtures';

test.describe('Navigation & multi-tenancy', () => {
  test(
    'home page shows the current market configuration',
    { tag: ['@NAV-05', '@smoke', '@market'] },
    async ({ homePage, page, ctx }) => {
      await homePage.open();

      await expect(homePage.marketInfo).toContainText(ctx.texts.marketName[ctx.market]); // translated market name
      await expect(homePage.marketInfo).toContainText(ctx.data.currency);
      await expect(homePage.marketInfo).toContainText(`${ctx.data.vatRate}%`);
      await expect(page.locator('html')).toHaveAttribute('lang', ctx.lang);
    },
  );

  test('main navigation is translated', { tag: ['@NAV-06', '@market'] }, async ({ homePage, ctx }) => {
    await homePage.open();

    await expect(homePage.header.navLink('home')).toHaveText(ctx.texts.nav.home);
    await expect(homePage.header.navLink('forms')).toHaveText(ctx.texts.nav.forms);
    await expect(homePage.header.navLink('tables')).toHaveText(ctx.texts.nav.tables);
    await expect(homePage.header.navLink('shop')).toHaveText(ctx.texts.nav.shop);
  });

  test('every page is reachable from the home page', { tag: ['@NAV-07', '@smoke'] }, async ({ homePage, page }) => {
    const pages = ['forms', 'dynamic', 'tables', 'frames', 'dialogs', 'shop'] as const;

    for (const name of pages) {
      await test.step(`the "${name}" card opens /${name}`, async () => {
        await homePage.open();
        await homePage.card(name).click();
        await expect(page).toHaveURL(new RegExp(`/${name}$`));
        await expect(homePage.title).toBeVisible();
      });
    }
  });

  test(
    'switching market keeps the current page and uses the default language',
    { tag: '@NAV-08' },
    async ({ formsPage, page }) => {
      await formsPage.open();
      await formsPage.header.switchMarket('uk');

      await expect(page).toHaveURL(/\/uk\/en\/forms$/);
      await expect(formsPage.phonePrefix).toHaveText('+44');
    },
  );

  test('switching language inside a multilingual market', { tag: '@NAV-09' }, async ({ homePage, page }) => {
    await homePage.open();
    await homePage.header.switchLanguage('fr');

    await expect(page).toHaveURL(/\/ch\/fr$/);
    await expect(homePage.header.languageButton('fr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });

  test(
    'a language not offered by the market redirects to its default language',
    { tag: '@NAV-10' },
    async ({ page }) => {
      await page.goto('de/fr/forms');
      await expect(page).toHaveURL(/\/de\/de$/);
    },
  );

  test('an unknown market shows the 404 page', { tag: '@NAV-11' }, async ({ page }) => {
    await page.goto('xx/en');
    await expect(page.getByTestId('not-found')).toBeVisible();
  });

  test('root URL redirects to the default market', { tag: ['@NAV-12', '@smoke'] }, async ({ page }) => {
    await page.goto('./');
    await expect(page).toHaveURL(/\/ch\/de$/);
  });
});

test.describe('Cookie banner', () => {
  test.use({ acceptCookies: false });

  test(
    'mentions the market privacy law and disappears after consent',
    { tag: ['@NAV-13', '@market'] },
    async ({ homePage, page, ctx }) => {
      await test.step(`the banner names ${ctx.data.privacyLaw}, in the market language`, async () => {
        await homePage.open();
        await expect(homePage.cookieBanner.root).toContainText(ctx.data.privacyLaw);
        await expect(homePage.cookieBanner.acceptButton).toHaveText(ctx.texts.cookieAccept);
      });

      await test.step('accepting hides it', async () => {
        await homePage.cookieBanner.accept();
        await expect(homePage.cookieBanner.root).toBeHidden();
      });

      await test.step('the consent is remembered after a reload', async () => {
        await page.reload();
        await expect(homePage.cookieBanner.root).toBeHidden();
        expect(await page.evaluate(() => localStorage.getItem('qa.cookieConsent'))).toBe('all');
      });
    },
  );

  test('"only necessary" choice is remembered', { tag: '@NAV-14' }, async ({ homePage, page }) => {
    await homePage.open();
    await homePage.cookieBanner.reject();

    expect(await page.evaluate(() => localStorage.getItem('qa.cookieConsent'))).toBe('necessary');
  });
});
