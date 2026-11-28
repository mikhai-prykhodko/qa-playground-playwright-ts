import { CartLine } from '@components/CartLine';

import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = 'cart';

  /**
   * The header mini-cart renders the same list and lines (same test ids). Scoping by the
   * <main> landmark keeps this page object on the cart page's own list.
   */
  readonly list = this.page.getByRole('main').getByTestId('cart-lines');
  readonly lines = this.list.getByTestId('cart-line');
  readonly empty = this.page.getByTestId('cart-empty');
  readonly summary = this.page.getByTestId('cart-summary');
  readonly subtotal = this.summary.getByTestId('summary-subtotal');
  readonly vat = this.summary.getByTestId('summary-vat');
  readonly shipping = this.summary.getByTestId('summary-shipping');
  readonly rounding = this.summary.getByTestId('summary-rounding');
  readonly total = this.summary.getByTestId('summary-total');
  readonly freeShippingHint = this.summary.getByTestId('free-shipping-hint');
  readonly checkoutButton = this.summary.getByTestId('checkout-button');

  line(productId: string): CartLine {
    return new CartLine(this.list.locator(`[data-testid="cart-line"][data-product-id="${productId}"]`));
  }

  async amount(field: 'subtotal' | 'vat' | 'shipping' | 'total'): Promise<number> {
    return Number(await this[field].getAttribute('data-amount'));
  }
}
