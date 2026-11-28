import { expect, test } from '@fixtures';

const TOTAL_ORDERS = 47;

test.describe('Orders table', () => {
  test.beforeEach(async ({ tablesPage }) => {
    await tablesPage.open();
  });

  test('shows the first page of 10 rows', { tag: ['@TBL-01', '@smoke'] }, async ({ tablesPage }) => {
    await expect(tablesPage.rows).toHaveCount(10);
    await expect(tablesPage.total).toContainText(String(TOTAL_ORDERS));
    await expect(tablesPage.pageInfo).toContainText('1');
    await expect(tablesPage.pageInfo).toContainText('5');
    await expect(tablesPage.prevPage).toBeDisabled();
  });

  test('sorts by amount ascending and descending', { tag: '@TBL-02' }, async ({ tablesPage }) => {
    await test.step('first click: ascending', async () => {
      await tablesPage.sortBy('amount');
      await expect(tablesPage.columnHeader('amount')).toHaveAttribute('aria-sort', 'ascending');
      const asc = (await tablesPage.columnValues('amount')).map(Number);

      expect(asc).toEqual([...asc].sort((a, b) => a - b));
    });

    await test.step('second click: descending', async () => {
      await tablesPage.sortBy('amount');
      await expect(tablesPage.columnHeader('amount')).toHaveAttribute('aria-sort', 'descending');
      const desc = (await tablesPage.columnValues('amount')).map(Number);

      expect(desc).toEqual([...desc].sort((a, b) => b - a));
    });
  });

  test('sorts by date', { tag: '@TBL-03' }, async ({ tablesPage }) => {
    await tablesPage.sortBy('date');
    const dates = await tablesPage.columnValues('date');

    expect(dates).toEqual([...dates].sort());
  });

  test('filters by city', { tag: '@TBL-04' }, async ({ tablesPage }) => {
    await tablesPage.filter.fill('Zürich');

    await test.step('only orders from Zürich are left', async () => {
      const cities = await tablesPage.columnTexts('city');

      expect(cities.length).toBeGreaterThan(0);
      expect(cities.every((c) => c === 'Zürich')).toBe(true);
    });
  });

  test('shows an empty state when nothing matches', { tag: '@TBL-05' }, async ({ tablesPage }) => {
    await tablesPage.filter.fill('no-such-customer');
    await expect(tablesPage.empty).toBeVisible();
    await expect(tablesPage.rows).toHaveCount(0);
  });

  test('paginates through all orders', { tag: '@TBL-06' }, async ({ tablesPage }) => {
    const seen = new Set<string>();

    for (let p = 1; p <= 5; p++) {
      await test.step(`collect the ids on page ${p}`, async () => {
        (await tablesPage.columnTexts('id')).forEach((id) => seen.add(id));

        if (p < 5) await tablesPage.nextPage.click();
      });
    }

    await test.step(`all ${TOTAL_ORDERS} orders seen once, the last page is partial`, async () => {
      expect(seen.size).toBe(TOTAL_ORDERS);
      await expect(tablesPage.nextPage).toBeDisabled();
      await expect(tablesPage.rows).toHaveCount(TOTAL_ORDERS % 10);
    });
  });

  test('changes the page size', { tag: '@TBL-07' }, async ({ tablesPage }) => {
    await tablesPage.pageSize.selectOption('25');
    await expect(tablesPage.rows).toHaveCount(25);
    await expect(tablesPage.pageInfo).toContainText('2');
  });

  test('selects all rows on the page and deletes one row', { tag: '@TBL-08' }, async ({ tablesPage }) => {
    await test.step('"select all" selects the 10 rows of the page', async () => {
      await tablesPage.selectAll.check();
      await expect(tablesPage.selectedInfo).toContainText('10');
    });

    await test.step('deleting a row updates the total and the selection', async () => {
      await tablesPage.deleteRow('ORD-1001');
      await expect(tablesPage.row('ORD-1001')).toHaveCount(0);
      await expect(tablesPage.total).toContainText(String(TOTAL_ORDERS - 1));
      await expect(tablesPage.selectedInfo).toContainText('9');
    });
  });

  test('amounts are formatted in the market currency', { tag: ['@TBL-09', '@market'] }, async ({ tablesPage }) => {
    const firstRow = tablesPage.rows.first();
    const amountCell = tablesPage.cell(firstRow, 'amount');
    const raw = Number(await amountCell.getAttribute('data-value'));

    const text = (await amountCell.textContent()) ?? '';

    expect(text.replace(/[  ]/g, ' ').replace(/’/g, "'")).toBe(tablesPage.money(raw));
  });
});
