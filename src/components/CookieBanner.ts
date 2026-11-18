import type { Locator, Page } from '@playwright/test';

export class CookieBanner {
  static readonly STORAGE_KEY = 'qa.cookieConsent';

  readonly root: Locator;
  readonly acceptButton: Locator;
  readonly rejectButton: Locator;

  constructor(page: Page) {
    this.root = page.getByTestId('cookie-banner');
    this.acceptButton = page.getByTestId('cookie-accept');
    this.rejectButton = page.getByTestId('cookie-reject');
  }

  async accept() {
    await this.acceptButton.click();
  }

  async reject() {
    await this.rejectButton.click();
  }
}
