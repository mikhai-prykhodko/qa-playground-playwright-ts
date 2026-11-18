import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class ShopPage extends BasePage {
  protected readonly path = 'shop';

  readonly grid = this.page.getByTestId('product-grid');
  readonly cards = this.page.getByTestId('product-card');
  readonly loading = this.page.getByTestId('products-loading');
  readonly error = this.page.getByTestId('products-error');
  readonly retry = this.page.getByTestId('products-retry');
  readonly addedToast = this.page.getByTestId('added-toast');

  product(id: string): Locator {
    return this.page.locator(`[data-testid="product-card"][data-product-id="${id}"]`);
  }

  async waitForProducts() {
    await expect(this.grid).toBeVisible();
  }

  async productIds(): Promise<string[]> {
    return this.cards.evaluateAll((cards) => cards.map((c) => c.getAttribute('data-product-id') ?? ''));
  }

  async addToCart(id: string, times = 1) {
    const button = this.product(id).getByTestId('add-to-cart');
    for (let i = 0; i < times; i++) await button.click();
  }
}
