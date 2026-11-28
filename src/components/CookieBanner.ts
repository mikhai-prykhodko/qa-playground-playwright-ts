import { step } from '@utils/step';

import { BaseComponent } from './BaseComponent';

/** Component object: the cookie consent banner. Root: [data-testid="cookie-banner"]. */
export class CookieBanner extends BaseComponent {
  static readonly STORAGE_KEY = 'qa.cookieConsent';

  readonly acceptButton = this.root.getByTestId('cookie-accept');
  readonly rejectButton = this.root.getByTestId('cookie-reject');

  @step('Accept cookies')
  async accept() {
    await this.acceptButton.click();
  }

  @step('Reject cookies')
  async reject() {
    await this.rejectButton.click();
  }
}
