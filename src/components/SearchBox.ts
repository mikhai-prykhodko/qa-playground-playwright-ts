import type { Locator } from '@playwright/test';

import { step } from '@utils/step';

import { BaseComponent } from './BaseComponent';

/**
 * Header search. The app gives it NO test ids: everything is located by ARIA role and
 * accessible name — how most real sites have to be automated. Root: role=search landmark.
 */
export class SearchBox extends BaseComponent {
  readonly input = this.root.getByRole('combobox');
  readonly suggestions = this.root.getByRole('listbox');
  readonly options = this.root.getByRole('option');

  /** A suggestion by its visible product name (the option's accessible name also contains the price). */
  option(productName: string): Locator {
    return this.options.filter({ hasText: productName });
  }

  @step((term: string) => `Type "${term}" in the search`)
  async type(term: string) {
    await this.input.fill(term);
  }

  /** Types and presses Enter without choosing a suggestion → shop filtered by the term. */
  @step((term: string) => `Search for "${term}"`)
  async submit(term: string) {
    await this.input.fill(term);
    await this.input.press('Enter');
  }
}
