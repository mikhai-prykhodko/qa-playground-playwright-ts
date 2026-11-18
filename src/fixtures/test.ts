import { test as base, expect } from '@playwright/test';
import { MARKETS, type Lang, type MarketCode } from '@data/markets';
import { TEXTS } from '@data/i18n';
import { USERS, type UserKey } from '@data/users';
import { CookieBanner } from '@components/CookieBanner';
import type { MarketContext } from '@pages/BasePage';
import { HomePage } from '@pages/HomePage';
import { LoginPage } from '@pages/LoginPage';
import { FormsPage } from '@pages/FormsPage';
import { DynamicPage } from '@pages/DynamicPage';
import { TablesPage } from '@pages/TablesPage';
import { FramesPage } from '@pages/FramesPage';
import { DialogsPage } from '@pages/DialogsPage';
import { ShopPage } from '@pages/ShopPage';
import { CartPage } from '@pages/CartPage';
import { CheckoutPage } from '@pages/CheckoutPage';

/** Options set per project in playwright.config.ts (or per file with test.use). */
export interface MarketOptions {
  market: MarketCode;
  lang: Lang;
  /** Pre-accept the cookie banner so it does not cover the page. */
  acceptCookies: boolean;
  /** Start the test already logged in (session injected, no UI login). */
  loggedInAs: UserKey | null;
}

interface Fixtures {
  ctx: MarketContext;
  homePage: HomePage;
  loginPage: LoginPage;
  formsPage: FormsPage;
  dynamicPage: DynamicPage;
  tablesPage: TablesPage;
  framesPage: FramesPage;
  dialogsPage: DialogsPage;
  shopPage: ShopPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
}

export const test = base.extend<MarketOptions & Fixtures>({
  market: ['ch', { option: true }],
  lang: ['de', { option: true }],
  acceptCookies: [true, { option: true }],
  loggedInAs: [null, { option: true }],

  ctx: async ({ market, lang }, use) => {
    const data = MARKETS[market];
    await use({ market, lang, data, locale: data.locale(lang), texts: TEXTS[lang] });
  },

  // Extend the built-in page: seed browser storage before any app code runs.
  page: async ({ page, acceptCookies, loggedInAs }, use) => {
    if (acceptCookies) {
      await page.addInitScript((key) => window.localStorage.setItem(key, 'all'), CookieBanner.STORAGE_KEY);
    }
    if (loggedInAs) {
      const { username, displayName, role } = USERS[loggedInAs];
      await page.addInitScript(
        (session) => window.sessionStorage.setItem('qa.session', JSON.stringify(session)),
        { username, displayName, role },
      );
    }
    await use(page);
  },

  homePage: async ({ page, ctx }, use) => use(new HomePage(page, ctx)),
  loginPage: async ({ page, ctx }, use) => use(new LoginPage(page, ctx)),
  formsPage: async ({ page, ctx }, use) => use(new FormsPage(page, ctx)),
  dynamicPage: async ({ page, ctx }, use) => use(new DynamicPage(page, ctx)),
  tablesPage: async ({ page, ctx }, use) => use(new TablesPage(page, ctx)),
  framesPage: async ({ page, ctx }, use) => use(new FramesPage(page, ctx)),
  dialogsPage: async ({ page, ctx }, use) => use(new DialogsPage(page, ctx)),
  shopPage: async ({ page, ctx }, use) => use(new ShopPage(page, ctx)),
  cartPage: async ({ page, ctx }, use) => use(new CartPage(page, ctx)),
  checkoutPage: async ({ page, ctx }, use) => use(new CheckoutPage(page, ctx)),
});

export { expect };
