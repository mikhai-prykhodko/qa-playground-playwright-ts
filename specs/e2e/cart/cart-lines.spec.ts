import { expect, test } from '@fixtures';

type OptionGroupName = 'sizes' | 'colors';

/**
 * Line logic: a cart line is one product in one variant.
 * Two variants → two lines; the same variant again → the existing line grows.
 */
test.describe('Cart lines per variant', { tag: '@journey' }, () => {
  let target: { id: string; group: OptionGroupName; values: string[] };

  test.beforeEach(async ({ shopping, shopPage, productPage }) => {
    await shopping.openShop();

    // discover a product where one option group offers at least two available values
    let found: typeof target | undefined;
    for (const id of await shopPage.productIdsWithOptions()) {
      await productPage.openProduct(id);
      for (const group of ['sizes', 'colors'] as const) {
        if (!(await productPage[group].root.count())) continue;

        const values = await productPage[group].values('available');

        if (values.length >= 2) {
          found = { id, group, values };
          break;
        }
      }

      if (found) break;
    }

    if (!found) {
      test.skip(true, 'No product with two available variants right now');

      return;
    }

    target = found;
  });

  test(
    'variants make separate lines, the same variant merges into one line',
    { tag: '@E2E-04' },
    async ({ productPage, cartPage }) => {
      const { id, group, values } = target;
      const other: OptionGroupName = group === 'sizes' ? 'colors' : 'sizes';

      const addVariant = async (value: string) => {
        await productPage.openProduct(id);
        await productPage[group].option(value).click();

        if (await productPage[other].root.count()) await productPage[other].chooseFirstAvailable();

        await productPage.addButton.click();
        await expect(productPage.addedToast).toBeVisible();
      };

      await test.step(`add variant "${values[0]}"`, () => addVariant(values[0]));

      await test.step(`add variant "${values[1]}"`, () => addVariant(values[1]));

      await test.step(`add variant "${values[0]}" again`, () => addVariant(values[0]));

      await test.step('two lines: the first variant has quantity 2', async () => {
        await cartPage.open();
        await expect(cartPage.lines).toHaveCount(2);
        // line ids are "<product>|<size>|<colour>" with raw ids; the visible text is translated ("Gelb")
        const first = cartPage.list.locator(`[data-testid="cart-line"][data-line-id*="|${values[0]}"]`);

        await expect(first.getByTestId('quantity-input')).toHaveValue('2');
        await expect(cartPage.header.cartCount).toHaveText('3');
      });
    },
  );
});
