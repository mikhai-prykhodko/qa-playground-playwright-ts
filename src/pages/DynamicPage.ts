import { BasePage } from './BasePage';

export class DynamicPage extends BasePage {
  protected readonly path = 'dynamic';

  readonly startLoading = this.page.getByTestId('start-loading');
  readonly spinner = this.page.getByTestId('spinner');
  readonly loadedText = this.page.getByTestId('loaded-text');
  readonly appearedText = this.page.getByTestId('appeared-text');
  readonly countdownButton = this.page.getByTestId('countdown-button');
  readonly countdownResult = this.page.getByTestId('countdown-result');
  readonly showToast = this.page.getByTestId('show-toast');
  readonly toast = this.page.getByTestId('toast');
  readonly ticker = this.page.getByTestId('ticker');

  /**
   * This button has a random id and class on each visit and no test id —
   * the only stable hook is its position inside the card with a known heading.
   */
  readonly randomIdButton = this.page
    .locator('article')
    .filter({ has: this.page.getByRole('heading', { name: /random|zufällig|aléatoire|casual/i }) })
    .getByRole('button');

  readonly randomIdCounter = this.page
    .locator('article')
    .filter({ has: this.page.getByRole('heading', { name: /random|zufällig|aléatoire|casual/i }) })
    .locator('p');
}
