import { expect } from '@playwright/test';

import { step } from '@utils/step';

import { BaseComponent } from './BaseComponent';
import { CartLine } from './CartLine';

/** Header mini-cart: toggle button + dropdown panel. Root: [data-testid="mini-cart-widget"]. */
export class MiniCart extends BaseComponent {
  readonly toggle = this.root.getByTestId('mini-cart-toggle');
  readonly count = this.root.getByTestId('cart-count');
  readonly panel = this.root.getByTestId('mini-cart');
  readonly lines = this.panel.getByTestId('cart-line');
  readonly subtotal = this.panel.getByTestId('mini-cart-subtotal');
  readonly empty = this.panel.getByTestId('mini-cart-empty');
  readonly viewCartLink = this.panel.getByTestId('mini-cart-view-cart');
  readonly closeButton = this.panel.getByTestId('mini-cart-close');

  /** A line by product id; scoped to the panel, so it never matches the cart page's own lines. */
  line(productId: string): CartLine {
    return new CartLine(this.panel.locator(`[data-testid="cart-line"][data-product-id="${productId}"]`));
  }

  @step('Open the mini-cart')
  async open() {
    if ((await this.toggle.getAttribute('aria-expanded')) !== 'true') await this.toggle.click();

    await expect(this.panel).toBeVisible();
  }

  @step('Close the mini-cart')
  async close() {
    await this.closeButton.click();
    await expect(this.panel).toBeHidden();
  }
}
