import type { Locator } from '@playwright/test';

import { step } from '@utils/step';

import { BaseComponent } from './BaseComponent';

export type StockStatus = 'in' | 'low' | 'out';

/**
 * A product card. The same component appears in the shop grid and in
 * "You may also like" on product pages — always create it from a scoped locator.
 */
export class ProductCard extends BaseComponent {
  readonly link = this.root.getByTestId('product-link');
  readonly name = this.root.getByTestId('product-name');
  readonly price = this.root.getByTestId('product-price');
  readonly regularPrice = this.root.getByTestId('product-regular-price');
  readonly badges = this.root.getByTestId('product-badge');
  readonly stock = this.root.getByTestId('product-stock');
  readonly rating = this.root.getByTestId('rating');
  /** Present for products without options. */
  readonly addButton = this.root.getByTestId('add-to-cart');
  /** Present instead of addButton for products with sizes/colours. */
  readonly chooseOptionsLink = this.root.getByTestId('choose-options');

  badge(kind: 'new' | 'sale'): Locator {
    return this.root.locator(`[data-testid="product-badge"][data-badge="${kind}"]`);
  }

  async id(): Promise<string> {
    return (await this.root.getAttribute('data-product-id')) ?? '';
  }

  async stockStatus(): Promise<StockStatus> {
    return (await this.root.getAttribute('data-stock')) as StockStatus;
  }

  async priceAmount(): Promise<number> {
    return Number(await this.price.getAttribute('data-amount'));
  }

  /** Everything the card shows, read in one go: the "expected" values for later steps. */
  async read(): Promise<{ id: string; name: string; price: number; currency: string; stock: StockStatus }> {
    return {
      id: await this.id(),
      name: (await this.name.textContent())?.trim() ?? '',
      price: await this.priceAmount(),
      currency: (await this.price.getAttribute('data-currency')) ?? '',
      stock: await this.stockStatus(),
    };
  }

  @step('Open the product from its card')
  async open() {
    await this.link.click();
  }
}
