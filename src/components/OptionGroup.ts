import type { Locator } from '@playwright/test';

import { step } from '@utils/step';

import { BaseComponent } from './BaseComponent';

/** Size or colour picker (ARIA radio group). Root: [data-testid="option-group"][data-option="size|color"]. */
export class OptionGroup extends BaseComponent {
  readonly options = this.root.getByRole('radio');
  readonly selectedLabel = this.root.getByTestId('option-selected');

  option(value: string): Locator {
    return this.root.locator(`[data-testid="option"][data-value="${value}"]`);
  }

  async values(filter: 'all' | 'available' | 'unavailable' = 'all'): Promise<string[]> {
    const all = await this.options.evaluateAll((els) =>
      els.map((e) => ({
        value: e.getAttribute('data-value') ?? '',
        available: e.getAttribute('data-available') === 'true',
      })),
    );

    return all.filter((o) => filter === 'all' || (filter === 'available') === o.available).map((o) => o.value);
  }

  /** Picks the first option that can actually be chosen; returns its value. */
  @step('Choose the first available option')
  async chooseFirstAvailable(): Promise<string> {
    const [value] = await this.values('available');

    if (!value) throw new Error('No available option in this group');

    await this.option(value).click();

    return value;
  }
}
