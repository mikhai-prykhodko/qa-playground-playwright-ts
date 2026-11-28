import { GLOSSARY } from '@data/localization';
import { expect, test } from '@fixtures';

/**
 * Terminology: one concept, one word — everywhere it appears. A shop that says "Warenkorb"
 * in the header but "Einkaufswagen" on the cart page confuses users and support.
 */
test.describe('Consistent terminology', { tag: ['@i18n', '@market'] }, () => {
  test.use({ loggedInAs: 'standard' });

  test.beforeEach(async ({ shopping }) => {
    await shopping.openShop();
    await shopping.addAnyInStockProduct();
  });

  test(
    '"cart" uses the glossary term in the header, mini-cart and cart page',
    { tag: '@I18N-08' },
    async ({ shopPage, cartPage, ctx }) => {
      const term = GLOSSARY[ctx.lang].cart;
      const miniCart = shopPage.header.miniCart;

      await test.step(`header: "${term}"`, async () => {
        await expect(miniCart.toggle).toHaveText(term);
      });

      await test.step(`mini-cart: "${term}" as its name and on its link`, async () => {
        await miniCart.open();
        await expect(miniCart.panel.getByRole('dialog').or(miniCart.panel)).toHaveAttribute('aria-label', term);
        await expect(miniCart.viewCartLink).toHaveText(term);
        await miniCart.close();
      });

      await test.step(`cart page: "${term}" as its title`, async () => {
        await cartPage.open();
        await expect(cartPage.title).toHaveText(term);
      });
    },
  );

  test(
    '"checkout" uses the glossary term on the button and the checkout page',
    { tag: '@I18N-09' },
    async ({ cartPage, checkoutPage, ctx }) => {
      const term = GLOSSARY[ctx.lang].checkout;

      await test.step(`cart button: "${term}"`, async () => {
        await cartPage.open();
        await expect(cartPage.checkoutButton).toHaveText(term);
      });

      await test.step(`checkout page title: "${term}"`, async () => {
        await cartPage.checkoutButton.click();
        await expect(checkoutPage.title).toHaveText(term);
      });
    },
  );
});
