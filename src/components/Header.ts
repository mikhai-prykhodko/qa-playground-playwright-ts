import type { Locator } from '@playwright/test';

import type { Lang, MarketCode } from '@data/markets';
import { step } from '@utils/step';

import { BaseComponent } from './BaseComponent';
import { MiniCart } from './MiniCart';
import { SearchBox } from './SearchBox';

type NavItem = 'home' | 'forms' | 'dynamic' | 'tables' | 'frames' | 'dialogs' | 'shop' | 'legacy';

/** Component object: the header shared by every page. Root: [data-testid="header"]. */
export class Header extends BaseComponent {
  readonly brand = this.root.getByTestId('brand');
  readonly marketSelect = this.root.getByTestId('market-select');
  readonly miniCart = new MiniCart(this.root.getByTestId('mini-cart-widget'));
  /** No test id: the search is found by its landmark role. */
  readonly search = new SearchBox(this.root.getByRole('search'));
  readonly cartCount = this.miniCart.count;
  readonly loginLink = this.root.getByTestId('login-link');
  readonly logoutButton = this.root.getByTestId('logout');
  readonly loggedInUser = this.root.getByTestId('logged-in-user');

  navLink(name: NavItem): Locator {
    return this.root.getByTestId(`nav-${name}`);
  }

  languageButton(lang: Lang): Locator {
    return this.root.getByTestId(`lang-${lang}`);
  }

  @step((market: MarketCode) => `Switch market to ${market.toUpperCase()}`)
  async switchMarket(market: MarketCode) {
    await this.marketSelect.selectOption(market);
  }

  @step((lang: Lang) => `Switch language to ${lang.toUpperCase()}`)
  async switchLanguage(lang: Lang) {
    await this.languageButton(lang).click();
  }

  @step('Log out')
  async logout() {
    await this.logoutButton.click();
  }
}
