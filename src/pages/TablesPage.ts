import type { Locator } from '@playwright/test';

import { step } from '@utils/step';

import { BasePage } from './BasePage';

export type Column = 'id' | 'customer' | 'city' | 'date' | 'amount' | 'status';

export class TablesPage extends BasePage {
  protected readonly path = 'tables';

  readonly table = this.page.getByTestId('orders-table');
  readonly rows = this.page.getByTestId('order-row');
  readonly filter = this.page.getByTestId('table-filter');
  readonly total = this.page.getByTestId('table-total');
  readonly selectedInfo = this.page.getByTestId('table-selected');
  readonly selectAll = this.page.getByTestId('select-all');
  readonly empty = this.page.getByTestId('table-empty');
  readonly pageSize = this.page.getByTestId('page-size');
  readonly pageInfo = this.page.getByTestId('page-info');
  readonly nextPage = this.page.getByTestId('page-next');
  readonly prevPage = this.page.getByTestId('page-prev');

  columnHeader(column: Column): Locator {
    return this.page.getByTestId(`col-${column}`);
  }

  @step((column: Column) => `Sort by ${column}`)
  async sortBy(column: Column) {
    await this.columnHeader(column).getByRole('button').click();
  }

  row(orderId: string): Locator {
    return this.page.locator(`[data-testid="order-row"][data-order-id="${orderId}"]`);
  }

  cell(row: Locator, column: Column): Locator {
    return row.locator(`[data-col="${column}"]`);
  }

  /** Text values of one column on the current page. */
  @step((column: Column) => `Read the ${column} column`)
  async columnTexts(column: Column): Promise<string[]> {
    return this.rows.locator(`[data-col="${column}"]`).allTextContents();
  }

  /** Raw (unformatted) values — data-value attribute when present, else text. */
  async columnValues(column: Column): Promise<string[]> {
    return this.rows
      .locator(`[data-col="${column}"]`)
      .evaluateAll((cells) => cells.map((c) => c.getAttribute('data-value') ?? c.textContent ?? ''));
  }

  @step((orderId: string) => `Delete order ${orderId}`)
  async deleteRow(orderId: string) {
    await this.row(orderId).getByRole('button').click();
  }
}
