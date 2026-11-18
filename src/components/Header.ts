import type { Locator, Page } from '@playwright/test';
import type { Lang, MarketCode } from '@data/markets';

/** Component object: the header is shared by every page. */
export class Header {
  readonly root: Locator;
  readonly marketSelect: Locator;
  readonly cartLink: Locator;
  readonly cartCount: Locator;
  readonly loginLink: Locator;
  readonly logoutButton: Locator;
  readonly loggedInUser: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByTestId('header');
    this.marketSelect = page.getByTestId('market-select');
    this.cartLink = page.getByTestId('cart-link');
    this.cartCount = page.getByTestId('cart-count');
    this.loginLink = page.getByTestId('login-link');
    this.logoutButton = page.getByTestId('logout');
    this.loggedInUser = page.getByTestId('logged-in-user');
  }

  navLink(name: 'home' | 'forms' | 'dynamic' | 'tables' | 'frames' | 'dialogs' | 'shop'): Locator {
    return this.page.getByTestId(`nav-${name}`);
  }

  languageButton(lang: Lang): Locator {
    return this.page.getByTestId(`lang-${lang}`);
  }

  async switchMarket(market: MarketCode) {
    await this.marketSelect.selectOption(market);
  }

  async switchLanguage(lang: Lang) {
    await this.languageButton(lang).click();
  }
}
