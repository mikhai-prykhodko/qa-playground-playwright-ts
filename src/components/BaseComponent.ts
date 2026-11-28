import type { Locator, Page } from '@playwright/test';

/**
 * Base for component objects: a part of the UI (header, banner, card, row…) found under a root locator.
 *
 * The only constructor lives here. Subclasses declare their elements as readonly fields,
 * scoped to the root, so they never match something with the same test id elsewhere on the page:
 *
 *   class ProductCard extends BaseComponent {
 *     readonly name = this.root.getByTestId('product-name');
 *     price(...)  // methods only for elements that need parameters
 *   }
 *   new ProductCard(page.getByTestId('product-card').first())
 *
 * Locators are lazy: they're resolved on every action, so fields never go stale.
 */
export abstract class BaseComponent {
  protected readonly page: Page;

  constructor(readonly root: Locator) {
    this.page = root.page();
  }
}
