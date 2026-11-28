import type { Locator } from '@playwright/test';

import { BaseComponent } from './BaseComponent';

/** One collapsible filter group. Root: [data-testid="facet-group"][data-facet="…"]. */
export class FacetGroup extends BaseComponent {
  readonly title = this.root.locator('summary');
  readonly options = this.root.getByTestId('facet-option');

  option(value: string): Locator {
    return this.root.locator(`[data-testid="facet-option"][data-value="${value}"]`);
  }

  checkbox(value: string): Locator {
    return this.option(value).getByRole('checkbox');
  }

  /** Number shown next to an option, e.g. "Bags (3)" → 3. */
  async count(value: string): Promise<number> {
    const text = (await this.option(value).getByTestId('facet-count').textContent()) ?? '';

    return Number(text.replace(/\D/g, ''));
  }

  async values(): Promise<string[]> {
    return this.options.evaluateAll((els) => els.map((e) => e.getAttribute('data-value') ?? ''));
  }

  async isExpanded(): Promise<boolean> {
    return this.root.evaluate((el) => (el as HTMLDetailsElement).open);
  }
}

/** Shop sidebar. Root: [data-testid="filter-panel"]. */
export class FilterPanel extends BaseComponent {
  readonly category = new FacetGroup(this.root.locator('[data-testid="facet-group"][data-facet="category"]'));
  readonly availability = new FacetGroup(this.root.locator('[data-testid="facet-group"][data-facet="availability"]'));
  readonly priceMin = this.root.getByTestId('price-min');
  readonly priceMax = this.root.getByTestId('price-max');
  readonly clearButton = this.root.getByTestId('clear-filters');
}
