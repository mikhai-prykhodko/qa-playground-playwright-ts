import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = 'cart';

  readonly items = this.page.getByTestId('cart-item');
  readonly empty = this.page.getByTestId('cart-empty');
  readonly subtotal = this.page.getByTestId('summary-subtotal');
  readonly vat = this.page.getByTestId('summary-vat');
  readonly shipping = this.page.getByTestId('summary-shipping');
  readonly total = this.page.getByTestId('summary-total');
  readonly freeShippingHint = this.page.getByTestId('free-shipping-hint');
  readonly checkoutButton = this.page.getByTestId('checkout-button');

  item(id: string): Locator {
    return this.page.locator(`[data-testid="cart-item"][data-product-id="${id}"]`);
  }

  async setQuantity(id: string, qty: number) {
    await this.item(id).getByTestId('cart-item-qty').fill(String(qty));
  }

  async remove(id: string) {
    await this.item(id).getByTestId('cart-item-remove').click();
  }
}
