import { expect, test } from '@fixtures';

/**
 * Narrowing a set of similar elements: chaining (search inside), filter() by text or by
 * a child locator, and()/or() to combine conditions, nth()/first()/last() for position
 * (position last: it breaks when the order changes).
 */
test.describe('Filtering and chaining', () => {
  test.beforeEach(async ({ shopping }) => {
    await shopping.openShop();
  });

  test('chaining: search inside a container', { tag: '@LOC-08' }, async ({ page, shopPage }) => {
    const [id] = await shopPage.productIds();
    const card = page.getByTestId('product-grid').locator(`[data-product-id="${id}"]`);

    await expect(card.getByRole('heading')).toHaveText(await shopPage.card(id).name.innerText());
  });

  test('filter({ hasText }) and filter({ hasNotText })', { tag: '@LOC-09' }, async ({ shopPage }) => {
    const [id] = await shopPage.productIds();
    const name = (await shopPage.card(id).name.innerText()).trim();

    await test.step(`hasText "${name}": exactly one card`, async () => {
      await expect(shopPage.cards.filter({ hasText: name })).toHaveCount(1);
    });

    await test.step('hasNotText: all the others', async () => {
      await expect(shopPage.cards.filter({ hasNotText: name })).toHaveCount((await shopPage.cards.count()) - 1);
    });
  });

  test(
    'filter({ has }) and filter({ hasNot }): cards by what they contain',
    { tag: '@LOC-10' },
    async ({ shopPage, page }) => {
      const onSale = shopPage.cards.filter({ has: page.locator('[data-badge="sale"]') });
      const notOnSale = shopPage.cards.filter({ hasNot: page.locator('[data-badge="sale"]') });

      await test.step('has + hasNot split the cards into two complete groups', async () => {
        expect((await onSale.count()) + (await notOnSale.count())).toBe(await shopPage.cards.count());
      });

      await test.step('every sale card shows a struck-through regular price', async () => {
        for (const card of await onSale.all()) await expect(card.locator('s')).toBeVisible();
      });
    },
  );

  test('and(): both conditions on the same element', { tag: '@LOC-11' }, async ({ shopPage, page }) => {
    // a button that is BOTH "add to cart" AND enabled
    const enabledAdd = page.getByTestId('add-to-cart').and(page.locator(':enabled'));

    await expect(enabledAdd).toHaveCount((await shopPage.directlyAddableProductIds()).length);
  });

  test('or(): whichever appears — grid or empty state', { tag: '@LOC-12' }, async ({ shopPage }) => {
    await shopPage.filters.priceMin.fill('999999');

    await test.step('grid.or(empty) matches whichever is shown — here the empty state', async () => {
      await expect(shopPage.grid.or(shopPage.empty)).toBeVisible();
      await expect(shopPage.empty).toBeVisible();
    });
  });

  test(
    'nth(), first(), last() — position, when order is the point of the test',
    { tag: '@LOC-13' },
    async ({ shopPage }) => {
      await shopPage.sortSelect.selectOption('price-asc');

      await test.step('sorted by price: first() ≤ nth(1) ≤ last()', async () => {
        const first = await shopPage.cards.first().getByTestId('product-price').getAttribute('data-amount');
        const last = await shopPage.cards.last().getByTestId('product-price').getAttribute('data-amount');
        const second = await shopPage.cards.nth(1).getByTestId('product-price').getAttribute('data-amount');

        expect(Number(first)).toBeLessThanOrEqual(Number(second));
        expect(Number(second)).toBeLessThanOrEqual(Number(last));
      });
    },
  );
});
