import { expect, type Locator, type Page } from '@playwright/test';

import { CookieBanner } from '@components/CookieBanner';
import { Footer } from '@components/Footer';
import { Header } from '@components/Header';
import type { Texts } from '@data/i18n';
import type { Lang, MarketCode, MarketData } from '@data/markets';
import { formatMoney } from '@utils/money';
import { step } from '@utils/step';

/** Everything a page object needs to know about the current tenant. */
export interface MarketContext {
  market: MarketCode;
  lang: Lang;
  locale: string;
  data: MarketData;
  texts: Texts;
}

/**
 * Base for page objects. The only constructor lives here; subclasses declare elements as
 * readonly fields (`readonly submit = this.page.getByTestId('…')`) and use methods only
 * for elements that need parameters. No getters.
 */
export abstract class BasePage {
  readonly header: Header;
  readonly cookieBanner: CookieBanner;
  readonly footer: Footer;
  readonly title: Locator;

  /** Path relative to /:market/:lang, e.g. "forms". Empty string = home. */
  protected abstract readonly path: string;

  constructor(
    protected readonly page: Page,
    protected readonly ctx: MarketContext,
  ) {
    this.header = new Header(page.getByTestId('header'));
    this.cookieBanner = new CookieBanner(page.getByTestId('cookie-banner'));
    this.footer = new Footer(page.getByRole('contentinfo'));
    this.title = page.getByTestId('page-title');
  }

  /** URL relative to baseURL, e.g. "ch/de/forms". */
  url(): string {
    return `${this.ctx.market}/${this.ctx.lang}${this.path ? `/${this.path}` : ''}`;
  }

  @step(function (this: BasePage) {
    return `Open /${this.url()}`;
  })
  async open(): Promise<this> {
    await this.page.goto(this.url());
    await expect(this.title).toBeVisible();

    return this;
  }

  /** Formats an amount exactly as the current market should display it. */
  money(amount: number): string {
    return formatMoney(amount, this.ctx.locale, this.ctx.data.currency);
  }
}
