import { test, expect } from '@fixtures';

const TOTAL_ORDERS = 47;

test.describe('Orders table', () => {
  test.beforeEach(async ({ tablesPage }) => {
    await tablesPage.open();
  });

  test('shows the first page of 10 rows', { tag: '@smoke' }, async ({ tablesPage }) => {
    await expect(tablesPage.rows).toHaveCount(10);
    await expect(tablesPage.total).toContainText(String(TOTAL_ORDERS));
    await expect(tablesPage.pageInfo).toContainText('1');
    await expect(tablesPage.pageInfo).toContainText('5');
    await expect(tablesPage.prevPage).toBeDisabled();
  });

  test('sorts by amount ascending and descending', async ({ tablesPage }) => {
    await tablesPage.sortBy('amount');
    await expect(tablesPage.columnHeader('amount')).toHaveAttribute('aria-sort', 'ascending');
    const asc = (await tablesPage.columnValues('amount')).map(Number);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));

    await tablesPage.sortBy('amount');
    await expect(tablesPage.columnHeader('amount')).toHaveAttribute('aria-sort', 'descending');
    const desc = (await tablesPage.columnValues('amount')).map(Number);
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });

  test('sorts by date', async ({ tablesPage }) => {
    await tablesPage.sortBy('date');
    const dates = await tablesPage.columnValues('date');
    expect(dates).toEqual([...dates].sort());
  });

  test('filters by city', async ({ tablesPage }) => {
    await tablesPage.filter.fill('Zürich');

    const cities = await tablesPage.columnTexts('city');
    expect(cities.length).toBeGreaterThan(0);
    expect(cities.every((c) => c === 'Zürich')).toBe(true);
  });

  test('shows an empty state when nothing matches', async ({ tablesPage }) => {
    await tablesPage.filter.fill('no-such-customer');
    await expect(tablesPage.empty).toBeVisible();
    await expect(tablesPage.rows).toHaveCount(0);
  });

  test('paginates through all orders', async ({ tablesPage }) => {
    const seen = new Set<string>();
    for (let p = 1; p <= 5; p++) {
      (await tablesPage.columnTexts('id')).forEach((id) => seen.add(id));
      if (p < 5) await tablesPage.nextPage.click();
    }
    expect(seen.size).toBe(TOTAL_ORDERS);
    await expect(tablesPage.nextPage).toBeDisabled();
    await expect(tablesPage.rows).toHaveCount(TOTAL_ORDERS % 10);
  });

  test('changes the page size', async ({ tablesPage }) => {
    await tablesPage.pageSize.selectOption('25');
    await expect(tablesPage.rows).toHaveCount(25);
    await expect(tablesPage.pageInfo).toContainText('2');
  });

  test('selects all rows on the page and deletes one row', async ({ tablesPage }) => {
    await tablesPage.selectAll.check();
    await expect(tablesPage.selectedInfo).toContainText('10');

    await tablesPage.deleteRow('ORD-1001');
    await expect(tablesPage.row('ORD-1001')).toHaveCount(0);
    await expect(tablesPage.total).toContainText(String(TOTAL_ORDERS - 1));
    await expect(tablesPage.selectedInfo).toContainText('9');
  });

  test('amounts are formatted in the market currency', { tag: '@market' }, async ({ tablesPage }) => {
    const firstRow = tablesPage.rows.first();
    const amountCell = tablesPage.cell(firstRow, 'amount');
    const raw = Number(await amountCell.getAttribute('data-value'));

    const text = (await amountCell.textContent()) ?? '';
    expect(text.replace(/[  ]/g, ' ').replace(/’/g, "'")).toBe(tablesPage.money(raw));
  });
});
