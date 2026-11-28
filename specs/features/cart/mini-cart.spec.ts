import { expect, test } from '@fixtures';
import { round2 } from '@utils/money';

/**
 * The header mini-cart and the cart page render the SAME CartLine component.
 * These tests prove the page objects keep the two containers apart.
 */
test.describe('Mini-cart', () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
  });

  test(
    'shows added products and updates count and subtotal',
    { tag: ['@CART-05', '@market'] },
    async ({ shopPage }) => {
      const [id] = await shopPage.directlyAddableProductIds();
      const { price } = await shopPage.card(id).read();

      await shopPage.addToCart(id);

      const miniCart = shopPage.header.miniCart;
      const line = miniCart.line(id);

      await test.step('the mini-cart shows the product and its price as subtotal', async () => {
        await miniCart.open();
        await expect(line.root).toBeVisible();
        await expect(miniCart.subtotal).toHaveAttribute('data-amount', String(price));
      });

      await test.step('increasing the quantity: count 2, subtotal doubles', async () => {
        await line.stepper.increaseButton.click();
        await expect(miniCart.count).toHaveText('2');
        await expect(miniCart.subtotal).toHaveAttribute('data-amount', String(round2(price * 2)));
      });

      await test.step('removing the line: the mini-cart is empty, count 0', async () => {
        await line.removeButton.click();
        await expect(miniCart.empty).toBeVisible();
        await expect(miniCart.count).toHaveText('0');
      });
    },
  );

  test('closes with Escape, outside click and the close button', { tag: '@CART-06' }, async ({ shopPage, page }) => {
    const miniCart = shopPage.header.miniCart;

    await test.step('Escape closes it', async () => {
      await miniCart.open();
      await page.keyboard.press('Escape');
      await expect(miniCart.panel).toBeHidden();
    });

    await test.step('a click outside closes it', async () => {
      await miniCart.open();
      await shopPage.title.click();
      await expect(miniCart.panel).toBeHidden();
    });

    await test.step('the close button closes it', async () => {
      await miniCart.open();
      await miniCart.close();
      await expect(miniCart.toggle).toHaveAttribute('aria-expanded', 'false');
    });
  });

  test(
    'same line in two containers: page objects never mix them up',
    { tag: '@CART-07' },
    async ({ shopPage, cartPage, page }) => {
      const [id] = await shopPage.directlyAddableProductIds();

      await test.step('open the cart page with the mini-cart on top', async () => {
        await shopPage.addToCart(id);
        await cartPage.open();
        await cartPage.header.miniCart.open();
      });

      await test.step('the line exists twice on the page, each page object sees exactly one', async () => {
        await expect(page.locator(`[data-testid="cart-line"][data-product-id="${id}"]`)).toHaveCount(2);
        await expect(cartPage.lines).toHaveCount(1);
        await expect(cartPage.header.miniCart.lines).toHaveCount(1);
      });

      await test.step('a change in the mini-cart shows on the cart page', async () => {
        await cartPage.header.miniCart.line(id).stepper.increaseButton.click();
        await expect(cartPage.line(id).stepper.input).toHaveValue('2');
      });
    },
  );

  test('"View cart" goes to the cart page and closes the panel', { tag: '@CART-08' }, async ({ shopPage, page }) => {
    const miniCart = shopPage.header.miniCart;

    await miniCart.open();
    await miniCart.viewCartLink.click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(miniCart.panel).toBeHidden();
  });
});
