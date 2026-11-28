import { expect, test } from '@fixtures';

test.describe('Shop filters, sorting and views', () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
  });

  test('result count matches the cards shown', { tag: ['@SHOP-01', '@market'] }, async ({ shopPage }) => {
    const shown = await shopPage.cards.count();

    await expect(shopPage.resultCount).toHaveAttribute('data-count', String(shown));
  });

  test(
    'category filter: result count equals the facet count',
    { tag: ['@SHOP-02', '@market'] },
    async ({ shopPage, page }) => {
      // discover a category that has products in this market
      const categories = await shopPage.filters.category.values();

      let chosen = '';
      for (const c of categories)
        if ((await shopPage.filters.category.count(c)) > 0) {
          chosen = c;
          break;
        }
      expect(chosen, 'at least one non-empty category').not.toBe('');
      const expected = await shopPage.filters.category.count(chosen);

      await test.step(`filter by "${chosen}": ${expected} products, filter in the URL`, async () => {
        await shopPage.filters.category.checkbox(chosen).check();
        await expect(page).toHaveURL(new RegExp(`category=${chosen}`));
        await expect(shopPage.cards).toHaveCount(expected);
      });
    },
  );

  test('"in stock only" hides sold-out products', { tag: ['@SHOP-03', '@market'] }, async ({ shopPage }) => {
    const total = await shopPage.cards.count();
    const soldOut = (await shopPage.outOfStockProductIds()).length;

    await test.step(`"in stock only": ${total} − ${soldOut} sold out = ${total - soldOut} products`, async () => {
      await shopPage.filters.availability.checkbox('in-stock').check();
      await expect(shopPage.cards).toHaveCount(total - soldOut);
      await expect(shopPage.grid.locator('[data-stock="out"]')).toHaveCount(0);
    });
  });

  test('price range keeps only prices inside it', { tag: '@SHOP-04' }, async ({ shopPage }) => {
    const prices = (await shopPage.prices()).sort((a, b) => a - b);
    const [min, max] = [prices[Math.floor(prices.length / 4)], prices[Math.floor((prices.length * 3) / 4)]];

    await test.step(`set the price range ${min}–${max}`, async () => {
      await shopPage.filters.priceMin.fill(String(min));
      await shopPage.filters.priceMax.fill(String(max));
      await expect(shopPage.cards).toHaveCount(prices.filter((p) => p >= min && p <= max).length);
    });

    await test.step('every price shown is inside the range', async () => {
      for (const p of await shopPage.prices()) {
        expect(p).toBeGreaterThanOrEqual(min);
        expect(p).toBeLessThanOrEqual(max);
      }
    });
  });

  for (const [sort, order] of [
    ['price-asc', 'ascending'],
    ['price-desc', 'descending'],
  ] as const) {
    test(`sorting by price, ${order}`, { tag: `@SHOP-05-${sort}` }, async ({ shopPage }) => {
      await test.step(`choose "${sort}"`, async () => {
        await shopPage.sortSelect.selectOption(sort);
        await expect(shopPage.sortSelect).toHaveValue(sort);
      });

      await test.step(`prices are in ${order} order`, async () => {
        const prices = await shopPage.prices();

        expect(prices).toEqual([...prices].sort((a, b) => (order === 'ascending' ? a - b : b - a)));
      });
    });
  }

  test(
    'sorting by name follows the language collation',
    { tag: ['@SHOP-06', '@market'] },
    async ({ shopPage, ctx }) => {
      await shopPage.sortSelect.selectOption('name');
      const names = shopPage.cards.getByTestId('product-name');
      const sorted = [...(await names.allTextContents())].sort((a, b) => a.localeCompare(b, ctx.locale));

      await expect(names).toHaveText(sorted);
    },
  );

  test('switches between grid and list view', { tag: '@SHOP-07' }, async ({ shopPage }) => {
    await test.step('the grid view is the default', async () => {
      await expect(shopPage.grid).toHaveAttribute('data-view', 'grid');
    });

    await test.step('"list" switches the view and the pressed button', async () => {
      await shopPage.listViewButton.click();
      await expect(shopPage.grid).toHaveAttribute('data-view', 'list');
      await expect(shopPage.listViewButton).toHaveAttribute('aria-pressed', 'true');
      await expect(shopPage.gridViewButton).toHaveAttribute('aria-pressed', 'false');
    });
  });

  test(
    'impossible filters show an empty state, "clear" restores everything',
    { tag: '@SHOP-08' },
    async ({ shopPage }) => {
      const total = await shopPage.cards.count();

      await test.step('a minimum price of 999999 shows the empty state', async () => {
        await shopPage.filters.priceMin.fill('999999');
        await expect(shopPage.empty).toBeVisible();
      });

      await test.step(`"clear" brings back all ${total} products`, async () => {
        await shopPage.filters.clearButton.click();
        await expect(shopPage.cards).toHaveCount(total);
      });
    },
  );

  test('filters live in the URL: a deep link restores them', { tag: '@SHOP-09' }, async ({ shopPage, page }) => {
    const { url, ids } = await test.step('set a filter, a sort order and the list view', async () => {
      await shopPage.filters.availability.checkbox('in-stock').check();
      await shopPage.sortSelect.selectOption('price-desc');
      await shopPage.listViewButton.click();

      return { url: page.url(), ids: await shopPage.productIds() };
    });

    await test.step('opening the same URL fresh restores all three and the same products', async () => {
      await page.goto(url);
      await shopPage.waitForProducts();
      await expect(shopPage.filters.availability.checkbox('in-stock')).toBeChecked();
      await expect(shopPage.sortSelect).toHaveValue('price-desc');
      await expect(shopPage.grid).toHaveAttribute('data-view', 'list');
      expect(await shopPage.productIds()).toEqual(ids);
    });
  });

  test('facet groups can be collapsed', { tag: '@SHOP-10' }, async ({ shopPage }) => {
    const group = shopPage.filters.category;

    await test.step('the category group is expanded by default', async () => {
      expect(await group.isExpanded()).toBe(true);
    });

    await test.step('clicking its title collapses it', async () => {
      await group.title.click();
      expect(await group.isExpanded()).toBe(false);
      await expect(group.options.first()).toBeHidden();
    });
  });
});
