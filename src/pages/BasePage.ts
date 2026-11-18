import { expect, type Locator, type Page } from '@playwright/test';
import { Header } from '@components/Header';
import { CookieBanner } from '@components/CookieBanner';
import type { Lang, MarketCode, MarketData } from '@data/markets';
import type { Texts } from '@data/i18n';
import { formatMoney } from '@utils/money';

/** Everything a page object needs to know about the current tenant. */
export interface MarketContext {
  market: MarketCode;
  lang: Lang;
  locale: string;
  data: MarketData;
  texts: Texts;
}

export abstract class BasePage {
  readonly header: Header;
  readonly cookieBanner: CookieBanner;
  readonly title: Locator;

  /** Path relative to /:market/:lang, e.g. "forms". Empty string = home. */
  protected abstract readonly path: string;

  constructor(
    protected readonly page: Page,
    protected readonly ctx: MarketContext,
  ) {
    this.header = new Header(page);
    this.cookieBanner = new CookieBanner(page);
    this.title = page.getByTestId('page-title');
  }

  get url(): string {
    return `${this.ctx.market}/${this.ctx.lang}${this.path ? `/${this.path}` : ''}`;
  }

  async open(): Promise<this> {
    await this.page.goto(this.url);
    await expect(this.title).toBeVisible();
    return this;
  }

  /** Formats an amount exactly as the current market should display it. */
  money(amount: number): string {
    return formatMoney(amount, this.ctx.locale, this.ctx.data.currency);
  }
}
