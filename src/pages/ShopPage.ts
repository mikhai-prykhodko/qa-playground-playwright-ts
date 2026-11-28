import { expect } from '@playwright/test';

import { FilterPanel } from '@components/FilterPanel';
import { ProductCard, type StockStatus } from '@components/ProductCard';
import { step } from '@utils/step';

import { BasePage } from './BasePage';

export type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'name' | 'rating';

/**
 * The shop knows nothing about the catalog in advance: tests DISCOVER what the live site
 * shows (ids, stock, prices) and then act on it.
 */
export class ShopPage extends BasePage {
  protected readonly path = 'shop';

  readonly filters = new FilterPanel(this.page.getByTestId('filter-panel'));
  readonly toolbar = this.page.getByTestId('shop-toolbar');
  readonly resultCount = this.toolbar.getByTestId('result-count');
  readonly sortSelect = this.toolbar.getByTestId('sort-select');
  readonly gridViewButton = this.toolbar.getByTestId('view-grid');
  readonly listViewButton = this.toolbar.getByTestId('view-list');
  readonly grid = this.page.getByTestId('product-grid');
  /** Cards of the shop grid only (not "related products" or other containers). */
  readonly cards = this.grid.getByTestId('product-card');
  readonly empty = this.page.getByTestId('products-empty');
  readonly loading = this.page.getByTestId('products-loading');
  readonly error = this.page.getByTestId('products-error');
  readonly retry = this.page.getByTestId('products-retry');
  readonly addedToast = this.page.getByTestId('added-toast');

  card(productId: string): ProductCard {
    return new ProductCard(this.grid.locator(`[data-testid="product-card"][data-product-id="${productId}"]`));
  }

  cardByName(name: string): ProductCard {
    return new ProductCard(
      this.cards.filter({ has: this.page.getByTestId('product-name').getByText(name, { exact: true }) }),
    );
  }

  @step('Wait for the products to load')
  async waitForProducts() {
    await expect(this.grid.or(this.empty)).toBeVisible();
  }

  /** Opens the shop with query params, e.g. { category: 'bags', sort: 'price-asc' }. */
  @step((params: Record<string, string>) => `Open the shop with ${new URLSearchParams(params)}`)
  async openWith(params: Record<string, string>) {
    await this.page.goto(`${this.url()}?${new URLSearchParams(params)}`);
    await this.waitForProducts();
  }

  // ---------- discovery: read the live page, never assume the catalog ----------

  private async scan(): Promise<{ id: string; stock: StockStatus; addable: boolean; sale: boolean; price: number }[]> {
    return this.cards.evaluateAll((cards) =>
      cards.map((c) => ({
        id: c.getAttribute('data-product-id') ?? '',
        stock: c.getAttribute('data-stock') as StockStatus,
        addable: !!c.querySelector('[data-testid="add-to-cart"]:not([disabled])'),
        sale: !!c.querySelector('[data-badge="sale"]'),
        price: Number(c.querySelector('[data-testid="product-price"]')?.getAttribute('data-amount')),
      })),
    );
  }

  @step('Find all products')
  async productIds(): Promise<string[]> {
    return (await this.scan()).map((p) => p.id);
  }

  /** In stock (including low stock): safe to buy without false negatives. */
  @step('Find in-stock products')
  async inStockProductIds(): Promise<string[]> {
    return (await this.scan()).filter((p) => p.stock !== 'out').map((p) => p.id);
  }

  @step('Find sold-out products')
  async outOfStockProductIds(): Promise<string[]> {
    return (await this.scan()).filter((p) => p.stock === 'out').map((p) => p.id);
  }

  /** In stock AND addable straight from the card (no size/colour to choose). */
  @step('Find products that can be added straight from the shop')
  async directlyAddableProductIds(): Promise<string[]> {
    return (await this.scan()).filter((p) => p.addable).map((p) => p.id);
  }

  /** In stock and needs options chosen on the product page first. */
  @step('Find products with sizes or colours')
  async productIdsWithOptions(): Promise<string[]> {
    return (await this.scan()).filter((p) => p.stock !== 'out' && !p.addable).map((p) => p.id);
  }

  @step('Find products on sale')
  async saleProductIds(): Promise<string[]> {
    return (await this.scan()).filter((p) => p.sale).map((p) => p.id);
  }

  @step('Read the prices')
  async prices(): Promise<number[]> {
    return (await this.scan()).map((p) => p.price);
  }

  @step((productId: string, times = 1) => `Add ${productId} to the cart ×${times}`)
  async addToCart(productId: string, times = 1) {
    for (let i = 0; i < times; i++) await this.card(productId).addButton.click();
  }
}
