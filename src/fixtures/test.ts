import { expect, test as base } from '@playwright/test';

import { CookieBanner } from '@components/CookieBanner';
import { TEXTS } from '@data/i18n';
import { KNOWN_ISSUES } from '@data/known-issues';
import { type Lang, type MarketCode, MARKETS } from '@data/markets';
import { type UserKey, USERS } from '@data/users';
import type { FlowPages } from '@flows/BaseFlow';
import { CheckoutFlow } from '@flows/CheckoutFlow';
import { ShoppingFlow } from '@flows/ShoppingFlow';
import type { MarketContext } from '@pages/BasePage';
import { CartPage } from '@pages/CartPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { DialogsPage } from '@pages/DialogsPage';
import { DynamicPage } from '@pages/DynamicPage';
import { FormsPage } from '@pages/FormsPage';
import { FramesPage } from '@pages/FramesPage';
import { HomePage } from '@pages/HomePage';
import { LegacyPage } from '@pages/LegacyPage';
import { LoginPage } from '@pages/LoginPage';
import { ProductPage } from '@pages/ProductPage';
import { ShopPage } from '@pages/ShopPage';
import { TablesPage } from '@pages/TablesPage';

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
  productPage: ProductPage;
  legacyPage: LegacyPage;
  /** Applies the known-issues registry to every test (automatic fixture). */
  // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- Playwright's type for a fixture without a value
  knownIssue: void;
  /** Business-level steps (flows) used by journeys in specs/e2e. */
  flowPages: FlowPages;
  shopping: ShoppingFlow;
  checkout: CheckoutFlow;
}

export const test = base.extend<MarketOptions & Fixtures>({
  market: ['ch', { option: true }],
  lang: ['de', { option: true }],
  acceptCookies: [true, { option: true }],
  loggedInAs: [null, { option: true }],

  // Runs for EVERY test: a test that matches a known bug in this project is annotated with the
  // bug and expected to fail. KNOWN_ISSUES=report keeps the annotation but lets it fail for real.
  knownIssue: [
    async ({}, use, testInfo) => {
      const ids = new Set(testInfo.tags.map((t) => t.replace(/^@/, '')));
      const issue = KNOWN_ISSUES.find(
        (i) =>
          i.tests.some((id) => ids.has(id)) &&
          (!i.projects || i.projects.includes(testInfo.project.name)) &&
          (!i.platforms || i.platforms.includes(process.platform)),
      );

      if (issue) {
        testInfo.annotations.push({ type: 'known issue', description: `${issue.id}: ${issue.description}` });

        if (issue.url) testInfo.annotations.push({ type: 'issue', description: issue.url });

        if (process.env.KNOWN_ISSUES !== 'report') testInfo.fail(true, `${issue.id}: ${issue.description}`);
      }

      await use();
    },
    { auto: true },
  ],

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

      await page.addInitScript((session) => window.sessionStorage.setItem('qa.session', JSON.stringify(session)), {
        username,
        displayName,
        role,
      });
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
  productPage: async ({ page, ctx }, use) => use(new ProductPage(page, ctx)),
  legacyPage: async ({ page, ctx }, use) => use(new LegacyPage(page, ctx)),

  flowPages: async ({ page, ctx, homePage, shopPage, productPage, cartPage, checkoutPage, loginPage }, use) =>
    use({ page, ctx, homePage, shopPage, productPage, cartPage, checkoutPage, loginPage }),
  shopping: async ({ flowPages }, use) => use(new ShoppingFlow(flowPages)),
  checkout: async ({ flowPages }, use) => use(new CheckoutFlow(flowPages)),
});

export { expect };
