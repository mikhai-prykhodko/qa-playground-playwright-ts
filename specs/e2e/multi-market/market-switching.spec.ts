import { MARKETS } from '@data/markets';
import { expect, test } from '@fixtures';
import type { AddedProduct } from '@flows/ShoppingFlow';
import { normalizeSpaces } from '@utils/money';

/**
 * A shopper in a multilingual market switches language mid-journey (same cart, re-formatted
 * prices), then visits another market (separate cart) and comes back (original cart intact).
 */
test.describe('Switching language and market', { tag: '@journey' }, () => {
  let product: AddedProduct;

  test.beforeEach(async ({ shopping, ctx }) => {
    test.skip(ctx.data.languages.length < 2, `${ctx.market} has a single language`);
    await shopping.openShop();
    product = await shopping.addAnyInStockProduct(2);
  });

  test(
    'switching language keeps the cart; switching market keeps carts apart',
    { tag: '@E2E-08' },
    async ({ shopPage, page, ctx }) => {
      const otherLang = ctx.data.languages.find((l) => l !== ctx.lang);

      if (!otherLang) throw new Error(`${ctx.market} has a single language (beforeEach should have skipped)`);

      const otherMarket = ctx.market === 'de' ? 'uk' : 'de';
      const miniCart = shopPage.header.miniCart;

      await test.step(`switch language ${ctx.lang} → ${otherLang}: same cart, prices formatted for the new locale`, async () => {
        await shopPage.header.switchLanguage(otherLang);
        await expect(page).toHaveURL(new RegExp(`/${ctx.market}/${otherLang}/shop`));
        await expect(miniCart.count).toHaveText('2');

        await miniCart.open();
        const unit = miniCart.line(product.id).unitPrice;
        // expected from the BROWSER's own Intl (Safari and Node format fr-CH differently)
        const expected = await page.evaluate(
          ([amount, locale, currency]) => new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount),
          [product.price, ctx.data.locale(otherLang), ctx.data.currency] as [number, string, string],
        );

        expect(normalizeSpaces((await unit.textContent()) ?? '')).toBe(normalizeSpaces(expected));
        await miniCart.close();
      });

      await test.step(`switch market ${ctx.market} → ${otherMarket}: a separate, empty cart`, async () => {
        await shopPage.header.switchMarket(otherMarket);
        await expect(page).toHaveURL(new RegExp(`/${otherMarket}/${MARKETS[otherMarket].languages[0]}/shop`));
        await expect(miniCart.count).toHaveText('0');
      });

      await test.step(`back to ${ctx.market}: the original cart is still there`, async () => {
        await shopPage.header.switchMarket(ctx.market);
        await expect(miniCart.count).toHaveText('2');
        await miniCart.open();
        await expect(miniCart.line(product.id).root).toBeVisible();
      });
    },
  );
});
