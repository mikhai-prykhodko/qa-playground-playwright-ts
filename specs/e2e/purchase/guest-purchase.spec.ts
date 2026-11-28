import { expect, test } from '@fixtures';
import type { AddedProduct } from '@flows/ShoppingFlow';

/**
 * The main revenue path, as a first-time visitor takes it.
 * Tagged @smoke too, so the "mobile" project runs it on a phone layout.
 */
test.describe('Guest purchase', { tag: ['@journey', '@critical', '@smoke', '@market'] }, () => {
  test.beforeEach(async ({ homePage, shopPage }) => {
    // a guest arrives on the home page and goes to the shop via the menu
    await homePage.open();
    await homePage.header.navLink('shop').click();
    await shopPage.waitForProducts();
  });

  test(
    'guest narrows the catalog, configures a product, logs in at checkout and buys',
    { tag: '@E2E-11' },
    async ({ shopPage, cartPage, shopping, checkout, page, ctx }) => {
      await test.step('narrow the catalog: in stock only, cheapest first', async () => {
        await shopPage.filters.availability.checkbox('in-stock').check();
        await shopPage.sortSelect.selectOption('price-asc');
        await expect(shopPage.grid.locator('[data-stock="out"]')).toHaveCount(0);
      });

      const added: AddedProduct =
        await test.step('configure and add a product (a simple one if none has options)', async () => {
          return (await shopping.addProductWithOptions(2)) ?? (await shopping.addAnyInStockProduct(2));
        });

      await test.step('check the mini-cart, then go to the cart', async () => {
        const miniCart = shopPage.header.miniCart;

        await expect(miniCart.count).toHaveText('2');
        await miniCart.open();
        await expect(miniCart.line(added.id).stepper.input).toHaveValue('2');
        await miniCart.viewCartLink.click();
        await expect(page).toHaveURL(/\/cart$/);
      });

      await test.step('change my mind: reduce the quantity to 1', async () => {
        const line = cartPage.line(added.id);

        await line.stepper.decreaseButton.click();
        await expect(line.stepper.input).toHaveValue('1');
        await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(added.price));
      });

      const order = await test.step('check out: log in when asked, then place the order', async () => {
        await checkout.startFromCart();
        await checkout.loginWhenAsked('standard');

        return checkout.placeOrder();
      });

      await test.step('see the confirmation and an empty cart', async () => {
        expect(order.orderNumber).toMatch(new RegExp(`^ORD-${ctx.market.toUpperCase()}-\\d{6}$`));
        await expect(cartPage.header.cartCount).toHaveText('0');
        await cartPage.open();
        await expect(cartPage.empty).toBeVisible();
      });
    },
  );
});
