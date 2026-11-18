import { BasePage } from './BasePage';

export class FramesPage extends BasePage {
  protected readonly path = 'frames';

  /** frameLocator: elements inside the iframe are resolved lazily and auto-waited. */
  readonly simpleFrame = this.page.frameLocator('[data-testid="simple-frame"]');
  readonly outerFrame = this.page.frameLocator('[data-testid="outer-frame"]');
  readonly innerFrame = this.outerFrame.frameLocator('#inner-frame');

  /** Playwright CSS/test-id locators pierce open shadow roots automatically. */
  readonly shadowCounter = this.page.getByTestId('shadow-counter');
  readonly shadowIncrement = this.shadowCounter.getByTestId('shadow-increment');
  readonly shadowDecrement = this.shadowCounter.getByTestId('shadow-decrement');
  readonly shadowCount = this.shadowCounter.getByTestId('shadow-count');
  readonly shadowUserCard = this.page.getByTestId('shadow-user-card');
}
