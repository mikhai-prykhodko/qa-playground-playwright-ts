import { expect, type Locator } from '@playwright/test';

import { OptionGroup } from '@components/OptionGroup';
import { ProductCard } from '@components/ProductCard';
import { QuantityStepper } from '@components/QuantityStepper';
import { ReviewCard } from '@components/ReviewCard';
import { step } from '@utils/step';

import { BasePage } from './BasePage';

export type ProductTab = 'description' | 'specs' | 'reviews';

/** /{market}/{lang}/shop/{productId} — a page made of nested blocks. */
export class ProductPage extends BasePage {
  protected readonly path = 'shop';

  readonly root = this.page.getByTestId('product-page');
  readonly notFound = this.page.getByTestId('product-not-found');
  readonly breadcrumb = this.page.getByRole('navigation', { name: /breadcrumb|brotkrumen|ariane|percorso/i });

  // Gallery
  readonly gallery = this.page.getByTestId('gallery');
  readonly galleryMain = this.gallery.getByTestId('gallery-main');
  readonly galleryThumbs = this.gallery.getByTestId('gallery-thumb');

  // Buy box (price, stock, options, quantity, add to cart)
  readonly buyBox = this.page.getByTestId('buy-box');
  readonly price = this.buyBox.getByTestId('product-price');
  readonly regularPrice = this.buyBox.getByTestId('product-regular-price');
  readonly stock = this.buyBox.getByTestId('product-stock');
  readonly badges = this.buyBox.getByTestId('product-badge');
  readonly sizes = new OptionGroup(this.buyBox.locator('[data-testid="option-group"][data-option="size"]'));
  readonly colors = new OptionGroup(this.buyBox.locator('[data-testid="option-group"][data-option="color"]'));
  readonly quantity = new QuantityStepper(this.buyBox.getByTestId('quantity-stepper'));
  readonly addButton = this.buyBox.getByTestId('add-to-cart');
  readonly variantError = this.buyBox.getByTestId('variant-error');
  readonly addedToast = this.page.getByTestId('added-toast');

  // Tabs
  readonly tabList = this.page.getByTestId('product-tabs').getByRole('tablist');
  readonly description = this.page.getByTestId('product-description');
  readonly specsTable = this.page.getByTestId('specs-table');
  readonly reviewList = this.page.getByTestId('review-list');
  /** Top-level reviews only: direct children of the list, not replies nested inside them. */
  readonly topLevelReviews = this.reviewList.locator(':scope > li > [data-testid="review-card"]');
  readonly noReviews = this.page.getByTestId('no-reviews');

  // Related products: same ProductCard component as the shop grid, different container
  readonly related = this.page.getByTestId('related-products');
  readonly relatedCards = this.related.getByTestId('product-card');

  @step((productId: string) => `Open product ${productId}`)
  async openProduct(productId: string) {
    await this.page.goto(`${this.url()}/${productId}`);
    await expect(this.title).toBeVisible();
  }

  async productId(): Promise<string> {
    return (await this.root.getAttribute('data-product-id')) ?? '';
  }

  async priceAmount(): Promise<number> {
    return Number(await this.price.getAttribute('data-amount'));
  }

  tab(name: ProductTab): Locator {
    return this.page.getByTestId(`tab-${name}`);
  }

  panel(name: ProductTab): Locator {
    return this.page.locator(`#panel-${name}`);
  }

  @step((name: ProductTab) => `Open the ${name} tab`)
  async openTab(name: ProductTab) {
    await this.tab(name).click();
    await expect(this.tab(name)).toHaveAttribute('aria-selected', 'true');
  }

  /** Value cell of a specs row, found by its (translated) label — not by position. */
  spec(label: string | RegExp): Locator {
    return this.specsTable.getByRole('row', { name: label }).getByRole('cell');
  }

  review(index: number): ReviewCard {
    return new ReviewCard(this.topLevelReviews.nth(index));
  }

  reviewByAuthor(author: string): ReviewCard {
    // filter on the card's OWN author: replies are nested inside, so match the first author element only
    return new ReviewCard(
      this.topLevelReviews.filter({
        has: this.page.locator(':scope > header [data-testid="review-author"]', { hasText: author }),
      }),
    );
  }

  relatedCard(index: number): ProductCard {
    return new ProductCard(this.relatedCards.nth(index));
  }

  /** Chooses the first available size and colour (whichever the product has). */
  @step('Choose the first available size and colour')
  async chooseAvailableOptions(): Promise<{ size?: string; color?: string }> {
    // count() doesn't wait: make sure the product (not the loading skeleton) is rendered first
    await expect(this.buyBox).toBeVisible();
    const chosen: { size?: string; color?: string } = {};

    if (await this.sizes.root.count()) chosen.size = await this.sizes.chooseFirstAvailable();

    if (await this.colors.root.count()) chosen.color = await this.colors.chooseFirstAvailable();

    return chosen;
  }
}
