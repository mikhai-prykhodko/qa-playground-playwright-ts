import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  protected readonly path = '';

  get marketInfo(): Locator {
    return this.page.getByTestId('market-info');
  }

  card(name: 'forms' | 'dynamic' | 'tables' | 'frames' | 'dialogs' | 'shop'): Locator {
    return this.page.getByTestId(`card-${name}`);
  }
}
