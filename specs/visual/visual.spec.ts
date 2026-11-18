import { test, expect } from '@fixtures';
import type { Lang, MarketCode } from '@data/markets';
import { dynamicMasks, freezeTime, waitForStableUi } from '@utils/visual';

/**
 * Visual regression tests (toHaveScreenshot).
 * Baselines live in specs/visual/__screenshots__ and are generated on Linux:
 *   npm run test:visual          # compare
 *   npm run test:visual:update   # accept new baselines
 */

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

    test('home', async ({ homePage, page }) => {
      await homePage.open();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot(`${market}-${lang}-home.png`, { fullPage: true });
    });

    test('forms', async ({ formsPage, page }) => {
      await formsPage.open();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot(`${market}-${lang}-forms.png`, { fullPage: true });
    });

    test('shop', async ({ shopPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot(`${market}-${lang}-shop.png`, { fullPage: true });
    });

    test('cart with items', async ({ shopPage, cartPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await shopPage.addToCart('p-backpack');
      await shopPage.addToCart('p-bottle', 2);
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
  test('header', async ({ homePage, page }) => {
    await homePage.open();
    await waitForStableUi(page);
    await expect(homePage.header.root).toHaveScreenshot('header.png');
  });

  test('header when logged in', async ({ loginPage, page }) => {
    await loginPage.open();
    await loginPage.login('standard_user', 'Test1234!');
    await expect(loginPage.header.loggedInUser).toBeVisible();
    await waitForStableUi(page);
    await expect(loginPage.header.root).toHaveScreenshot('header-logged-in.png');
  });

  test('product card: in stock and out of stock', async ({ shopPage, page }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
    await waitForStableUi(page);
    await expect(shopPage.product('p-backpack')).toHaveScreenshot('product-card.png');
    await expect(shopPage.product('p-tea')).toHaveScreenshot('product-card-out-of-stock.png');
  });

  test('product card hover state', async ({ shopPage, page }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
    await shopPage.product('p-jacket').hover();
    await waitForStableUi(page);
    await expect(shopPage.product('p-jacket')).toHaveScreenshot('product-card-hover.png');
  });

  test('form validation errors', async ({ formsPage, page }) => {
    await formsPage.open();
    await formsPage.postalCode.fill('ABCD');
    await formsPage.password.fill('abc');
    await formsPage.submit();
    await waitForStableUi(page);
    await expect(formsPage.form).toHaveScreenshot('form-errors.png');
  });

  test('custom dropdown open', async ({ formsPage, page }) => {
    await formsPage.open();
    await formsPage.contactTrigger.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    // The list is absolutely positioned and overflows the field, so capture the whole form card.
    await expect(formsPage.form).toHaveScreenshot('dropdown-open.png');
  });

  test('form submitted successfully', async ({ formsPage, page }) => {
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

  test('orders table', async ({ tablesPage, page }) => {
    await tablesPage.open();
    await tablesPage.sortBy('amount');
    await waitForStableUi(page);
    await expect(page).toHaveScreenshot('tables-sorted-by-amount.png', { fullPage: true });
  });

  test('modal dialog', async ({ dialogsPage, page }) => {
    await dialogsPage.open();
    await dialogsPage.openModalButton.click();
    await expect(dialogsPage.modal).toBeVisible();
    await expect(page).toHaveScreenshot('modal.png');
  });

  test('hover menu open', async ({ dialogsPage, page }) => {
    await dialogsPage.open();
    await dialogsPage.hoverMenu.hover();
    await expect(dialogsPage.menuItems.first()).toBeVisible();
    // The open list overflows its parent, so take the viewport instead of the element.
    await expect(page).toHaveScreenshot('hover-menu.png');
  });

  test('dynamic page in its final state (live price masked)', async ({ dynamicPage, page }) => {
    await dynamicPage.open();
    await expect(dynamicPage.appearedText).toBeVisible({ timeout: 4_000 });
    await expect(dynamicPage.countdownButton).toBeEnabled({ timeout: 5_000 });
    await waitForStableUi(page);
    await expect(page).toHaveScreenshot('dynamic.png', { fullPage: true, mask: dynamicMasks(page) });
  });

  test('frames and shadow DOM', async ({ framesPage, page }) => {
    await framesPage.open();
    await expect(framesPage.simpleFrame.getByTestId('frame-greet')).toBeVisible();
    await expect(framesPage.innerFrame.getByTestId('inner-button')).toBeVisible();
    await waitForStableUi(page);
    await expect(page).toHaveScreenshot('frames.png', { fullPage: true });
  });

  test.describe('logged in', () => {
    test.use({ loggedInAs: 'standard' });

    test('checkout form with market payment methods', async ({ shopPage, checkoutPage, page }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await shopPage.addToCart('p-knife');
      await checkoutPage.open();
      await waitForStableUi(page);
      await expect(page).toHaveScreenshot('checkout.png', { fullPage: true });
    });
  });
});

test.describe('cookie banner', { tag: '@visual' }, () => {
  test.use({ acceptCookies: false });

  for (const [market, lang] of [['ch', 'fr'], ['uk', 'en']] as [MarketCode, Lang][]) {
    test(`banner · ${market}-${lang}`, async ({ homePage, page }) => {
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

  test('home', async ({ homePage, page }) => {
    await homePage.open();
    await waitForStableUi(page);
    await expect(page).toHaveScreenshot('mobile-home.png', { fullPage: true });
  });

  test('shop', async ({ shopPage, page }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
    await waitForStableUi(page);
    await expect(page).toHaveScreenshot('mobile-shop.png', { fullPage: true });
  });

  test('cart', async ({ shopPage, cartPage, page }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
    await shopPage.addToCart('p-jacket');
    await cartPage.open();
    await waitForStableUi(page);
    await expect(page).toHaveScreenshot('mobile-cart.png', { fullPage: true });
  });
});
