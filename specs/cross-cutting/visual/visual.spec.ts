import type { Lang, MarketCode } from '@data/markets';
import { USERS } from '@data/users';
import { expect, test } from '@fixtures';
import { dynamicMasks, freezeTime, waitForStableUi } from '@utils/visual';

/**
 * Visual regression tests (toHaveScreenshot).
 * Baselines live in specs/visual/__screenshots__ and are generated on Linux:
 *   npm run test:visual          # compare
 *   npm run test:visual:update   # accept new baselines
 */

test.describe('Visual regression', () => {
  test.beforeEach(async ({ page }) => {
    await freezeTime(page);
  });

  // ---------------------------------------------------------------------------
  // Full pages per market: catches layout breaks caused by longer translations,
  // different currency formats or market-specific content.
  // ---------------------------------------------------------------------------
  const MARKETS: [MarketCode, Lang][] = [
    ['ch', 'de'],
    ['ch', 'fr'],
    ['de', 'de'],
    ['uk', 'en'],
  ];

  for (const [market, lang] of MARKETS) {
    test.describe(`pages · ${market}-${lang}`, { tag: '@visual' }, () => {
      test.use({ market, lang });

      test('home', { tag: `@VIS-01-${market}-${lang}` }, async ({ homePage, page }) => {
        await homePage.open();
        await waitForStableUi(page);
        await expect(page).toHaveScreenshot(`${market}-${lang}-home.png`, { fullPage: true });
      });

      test('forms', { tag: `@VIS-02-${market}-${lang}` }, async ({ formsPage, page }) => {
        await formsPage.open();
        await waitForStableUi(page);
        await expect(page).toHaveScreenshot(`${market}-${lang}-forms.png`, { fullPage: true });
      });

      test('shop', { tag: `@VIS-03-${market}-${lang}` }, async ({ shopPage, page }) => {
        await shopPage.open();
        await shopPage.waitForProducts();
        await waitForStableUi(page);
        await expect(page).toHaveScreenshot(`${market}-${lang}-shop.png`, { fullPage: true });
      });

      test('cart with items', { tag: `@VIS-04-${market}-${lang}` }, async ({ shopPage, cartPage, page }) => {
        await shopPage.open();
        await shopPage.waitForProducts();
        const [first, second] = await shopPage.directlyAddableProductIds();

        await shopPage.addToCart(first);
        await shopPage.addToCart(second ?? first, 2);
        await cartPage.open();
        await waitForStableUi(page);
        await expect(page).toHaveScreenshot(`${market}-${lang}-cart.png`, { fullPage: true });
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Components and UI states on the reference market (element screenshots).
  // ---------------------------------------------------------------------------
  test.describe('components · ch-de', { tag: '@visual' }, () => {
    test('header', { tag: '@VIS-05' }, async ({ homePage, page }) => {
      await homePage.open();
      await waitForStableUi(page);
      await expect(homePage.header.root).toHaveScreenshot('header.png');
    });

    test('header when logged in', { tag: '@VIS-06' }, async ({ loginPage, page }) => {
      await loginPage.open();
      await loginPage.login(USERS.standard.username, USERS.standard.password);
      await expect(loginPage.header.loggedInUser).toBeVisible();
      await waitForStableUi(page);
      await expect(loginPage.header.root).toHaveScreenshot('header-logged-in.png');
    });

    test('product card: in stock and out of stock', { tag: '@VIS-07' }, async ({ shopPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await waitForStableUi(page);
      const [inStock] = await shopPage.inStockProductIds();

      await expect(shopPage.card(inStock).root).toHaveScreenshot('product-card.png');
      const [soldOut] = await shopPage.outOfStockProductIds();

      if (soldOut) await expect(shopPage.card(soldOut).root).toHaveScreenshot('product-card-out-of-stock.png');
    });

    test('product card hover state', { tag: '@VIS-08' }, async ({ shopPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      const [id] = await shopPage.productIds();

      await shopPage.card(id).root.hover();
      await waitForStableUi(page);
      await expect(shopPage.card(id).root).toHaveScreenshot('product-card-hover.png');
    });

    test('shop list view with filters', { tag: '@VIS-09' }, async ({ shopPage, page }) => {
      await shopPage.openWith({ view: 'list', inStock: '1', sort: 'price-desc' });
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('shop-list-view.png', { fullPage: true });
    });

    test(
      'product page with options chosen and reviews open',
      { tag: '@VIS-10' },
      async ({ shopPage, productPage, page }) => {
        await shopPage.open();
        await shopPage.waitForProducts();
        const [id] = await shopPage.productIdsWithOptions();

        await productPage.openProduct(id);
        await productPage.chooseAvailableOptions();
        await productPage.openTab('reviews');
        await waitForStableUi(page);
        await expect(page).toHaveScreenshot('product-page.png', { fullPage: true });
      },
    );

    test('mini-cart open with a line', { tag: '@VIS-11' }, async ({ shopPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await shopPage.addToCart((await shopPage.directlyAddableProductIds())[0]);
      await waitForStableUi(page);
      await shopPage.header.miniCart.open();
      await expect(page).toHaveScreenshot('mini-cart.png');
    });

    test('product not found', { tag: '@VIS-12' }, async ({ productPage, page }) => {
      await productPage.openProduct('p-unknown');
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('product-not-found.png');
    });

    test('form validation errors', { tag: '@VIS-13' }, async ({ formsPage, page }) => {
      await formsPage.open();
      await formsPage.postalCode.fill('ABCD');
      await formsPage.password.fill('abc');
      await formsPage.submit();
      await waitForStableUi(page);
      await expect(formsPage.form).toHaveScreenshot('form-errors.png');
    });

    test('custom dropdown open', { tag: '@VIS-14' }, async ({ formsPage, page }) => {
      await formsPage.open();
      await formsPage.contactTrigger.click();
      await expect(page.getByRole('listbox')).toBeVisible();
      // The list is absolutely positioned and overflows the field, so capture the whole form card.
      await expect(formsPage.form).toHaveScreenshot('dropdown-open.png');
    });

    test('form submitted successfully', { tag: '@VIS-15' }, async ({ formsPage, page }) => {
      await formsPage.open();
      await formsPage.fill({
        firstName: 'Anna',
        lastName: 'Müller',
        email: 'anna@example.com',
        password: 'Str0ng!Pass',
        postalCode: '8001',
        gender: 'female',
        acceptTerms: true,
      });
      await formsPage.submit();
      await waitForStableUi(page);
      await expect(formsPage.success).toHaveScreenshot('form-success.png');
    });

    test('orders table', { tag: '@VIS-16' }, async ({ tablesPage, page }) => {
      await tablesPage.open();
      await tablesPage.sortBy('amount');
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('tables-sorted-by-amount.png', { fullPage: true });
    });

    test('modal dialog', { tag: '@VIS-17' }, async ({ dialogsPage, page }) => {
      await dialogsPage.open();
      await dialogsPage.openModalButton.click();
      await expect(dialogsPage.modal).toBeVisible();
      await expect(page).toHaveScreenshot('modal.png');
    });

    test('hover menu open', { tag: '@VIS-18' }, async ({ dialogsPage, page }) => {
      await dialogsPage.open();
      await dialogsPage.hoverMenu.hover();
      await expect(dialogsPage.menuItems.first()).toBeVisible();
      // The open list overflows its parent, so take the viewport instead of the element.
      await expect(page).toHaveScreenshot('hover-menu.png');
    });

    test('dynamic page in its final state (live price masked)', { tag: '@VIS-19' }, async ({ dynamicPage, page }) => {
      await dynamicPage.open();
      await expect(dynamicPage.appearedText).toBeVisible({ timeout: 4_000 });
      await expect(dynamicPage.countdownButton).toBeEnabled({ timeout: 5_000 });
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('dynamic.png', { fullPage: true, mask: dynamicMasks(page) });
    });

    test('frames and shadow DOM', { tag: '@VIS-20' }, async ({ framesPage, page }) => {
      await framesPage.open();
      await expect(framesPage.simpleFrame.getByTestId('frame-greet')).toBeVisible();
      await expect(framesPage.innerFrame.getByTestId('inner-button')).toBeVisible();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('frames.png', { fullPage: true });
    });

    test.describe('logged in', () => {
      test.use({ loggedInAs: 'standard' });

      test(
        'checkout form with market payment methods',
        { tag: '@VIS-21' },
        async ({ shopPage, checkoutPage, page }) => {
          await shopPage.open();
          await shopPage.waitForProducts();
          await shopPage.addToCart((await shopPage.directlyAddableProductIds())[0]);
          await checkoutPage.open();
          await waitForStableUi(page);
          await expect(page).toHaveScreenshot('checkout.png', { fullPage: true });
        },
      );
    });
  });

  test.describe('cookie banner', { tag: '@visual' }, () => {
    test.use({ acceptCookies: false });

    for (const [market, lang] of [
      ['ch', 'fr'],
      ['uk', 'en'],
    ] as [MarketCode, Lang][]) {
      test(`banner · ${market}-${lang}`, { tag: `@VIS-22-${market}-${lang}` }, async ({ homePage, page }) => {
        await page.goto(`${market}/${lang}`);
        await expect(homePage.cookieBanner.root).toBeVisible();
        await expect(homePage.cookieBanner.root).toHaveScreenshot(`cookie-banner-${market}-${lang}.png`);
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Mobile layout (runs only in the "visual-mobile" project).
  // ---------------------------------------------------------------------------
  test.describe('mobile · ch-fr', { tag: ['@visual', '@mobile'] }, () => {
    test.use({ market: 'ch', lang: 'fr' });

    test('home', { tag: '@VIS-23' }, async ({ homePage, page }) => {
      await homePage.open();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('mobile-home.png', { fullPage: true });
    });

    test('shop', { tag: '@VIS-24' }, async ({ shopPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('mobile-shop.png', { fullPage: true });
    });

    test('cart', { tag: '@VIS-25' }, async ({ shopPage, cartPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await shopPage.addToCart((await shopPage.directlyAddableProductIds())[0]);
      await cartPage.open();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('mobile-cart.png', { fullPage: true });
    });
  });
});
