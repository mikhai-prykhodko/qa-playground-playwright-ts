import type { Locator } from '@playwright/test';

import { BaseComponent } from './BaseComponent';

/**
 * Site footer — no test ids, only landmarks and text. Root: <footer> (role contentinfo).
 * Columns are <nav> elements named by their heading ("Help", "Legal" …).
 */
export class Footer extends BaseComponent {
  readonly columns = this.root.getByRole('navigation');
  readonly links = this.columns.getByRole('link');
  readonly copyright = this.root.getByText(/^© \d{4} QA Playground/);
  readonly backToTop = this.root.getByRole('link', { name: '↑' });

  column(name: string | RegExp): Locator {
    return this.root.getByRole('navigation', { name });
  }

  link(name: string | RegExp): Locator {
    return this.root.getByRole('link', { name, exact: typeof name === 'string' });
  }

  /** Payment badges carry a title like "TWINT accepted" — getByTitle matches a substring. */
  paymentBadge(method: string): Locator {
    return this.root.getByTitle(method);
  }
}
