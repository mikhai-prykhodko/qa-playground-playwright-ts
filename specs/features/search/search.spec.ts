import { expect, test } from '@fixtures';

/**
 * Header search (ARIA combobox, no test ids). The search term is DISCOVERED from a product
 * name in the live shop, so the tests don't depend on the catalog.
 */
test.describe('Header search', () => {
  let productName: string;
  let productId: string;

  test.beforeEach(async ({ shopping, shopPage }) => {
    await shopping.openShop();
    [productId] = await shopPage.productIds();
    productName = (await shopPage.card(productId).name.innerText()).trim();
  });

  test('typing part of a name suggests the product', { tag: ['@SRCH-01', '@market'] }, async ({ shopPage }) => {
    const search = shopPage.header.search;

    await search.type(productName.slice(0, 4));

    await expect(search.input).toHaveAttribute('aria-expanded', 'true');
    await expect(search.option(productName)).toBeVisible();
  });

  test('a suggestion opens the product page', { tag: '@SRCH-02' }, async ({ shopPage, productPage, page }) => {
    const search = shopPage.header.search;

    await test.step(`pick "${productName}" from the suggestions`, async () => {
      await search.type(productName.slice(0, 4));
      await search.option(productName).click();
    });

    await test.step('its product page opens, the search box is cleared', async () => {
      await expect(page).toHaveURL(new RegExp(`/shop/${productId}$`));
      await expect(productPage.title).toHaveText(productName);
      await expect(search.input).toHaveValue('');
    });
  });

  test(
    'keyboard: ArrowDown marks a suggestion active, Enter opens it',
    { tag: '@SRCH-03' },
    async ({ shopPage, page }) => {
      const search = shopPage.header.search;

      await search.type(productName.slice(0, 4));
      await expect(search.options.first()).toBeVisible();

      await test.step('ArrowDown marks the first suggestion active', async () => {
        await search.input.press('ArrowDown');
        await expect(search.options.first()).toHaveAttribute('aria-selected', 'true');
        await expect(search.input).toHaveAttribute('aria-activedescendant', /.+/);
      });

      await test.step('Enter opens it', async () => {
        await search.input.press('Enter');
        await expect(page).toHaveURL(/\/shop\/p-/);
      });
    },
  );

  test(
    'Enter without a suggestion shows the filtered shop, with a way to clear it',
    { tag: '@SRCH-04' },
    async ({ shopPage, page }) => {
      const term = productName.slice(0, 4);

      await shopPage.header.search.submit(term);

      await test.step(`the shop shows only products containing "${term}"`, async () => {
        await expect(page).toHaveURL(new RegExp(`\\?q=${encodeURIComponent(term)}`));
        const names = await shopPage.cards.getByTestId('product-name').allInnerTexts();

        expect(names.length).toBeGreaterThan(0);
        for (const n of names) expect(n.toLowerCase()).toContain(term.toLowerCase());
      });

      await test.step('"Clear search" removes the term', async () => {
        await page.getByRole('status').getByRole('button').click();
        await expect(page).not.toHaveURL(/\?q=/);
      });
    },
  );

  test('a term with no match says so', { tag: '@SRCH-05' }, async ({ shopPage }) => {
    const search = shopPage.header.search;

    await search.type('zzqx');
    await expect(search.suggestions).toContainText('zzqx');
    await expect(search.options).toHaveCount(0);
  });

  test('Escape closes the suggestions', { tag: '@SRCH-06' }, async ({ shopPage }) => {
    const search = shopPage.header.search;

    await test.step('typing opens the suggestions', async () => {
      await search.type(productName.slice(0, 4));
      await expect(search.suggestions).toBeVisible();
    });

    await test.step('Escape closes them', async () => {
      await search.input.press('Escape');
      await expect(search.suggestions).toBeHidden();
    });
  });
});
