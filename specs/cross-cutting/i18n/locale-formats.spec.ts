import { DATE_FORMAT, MONEY_FORMAT } from '@data/localization';
import { expect, test } from '@fixtures';
import { normalizeSpaces } from '@utils/money';

/**
 * Number, currency and date formats per market — checked against written rules
 * (currency symbol position, decimal and grouping separators), not against a library.
 */
test.describe('Locale formats', { tag: ['@i18n', '@market'] }, () => {
  test('prices: currency position and decimal separator', { tag: '@I18N-01' }, async ({ shopping, shopPage, ctx }) => {
    const format = MONEY_FORMAT[`${ctx.market}-${ctx.lang}`];

    await shopping.openShop();

    for (const text of await shopPage.cards.getByTestId('product-price').allInnerTexts()) {
      expect(normalizeSpaces(text), `price "${text}"`).toMatch(format.pattern);
    }
  });

  test(
    'large amounts use the thousands separator of the locale',
    { tag: '@I18N-02' },
    async ({ shopping, cartPage, ctx }) => {
      const format = MONEY_FORMAT[`${ctx.market}-${ctx.lang}`];

      await shopping.openShop();
      const product = await shopping.addAnyInStockProduct();

      const { total, amount } = await test.step('99 items push the total above 1000', async () => {
        await cartPage.open();
        await cartPage.line(product.id).stepper.set(99);
        await expect(cartPage.total).not.toHaveAttribute('data-amount', String(product.price));
        const value = Number(await cartPage.total.getAttribute('data-amount'));

        expect(value).toBeGreaterThan(1000);

        return { total: normalizeSpaces(await cartPage.total.innerText()), amount: value };
      });

      await test.step(`"${total}" has the ${ctx.locale} currency format`, async () => {
        expect(total).toMatch(format.pattern);
      });

      await test.step(`thousands are grouped as ${ctx.locale} requires`, async () => {
        // a separator is only required once the integer part is long enough for this locale
        const integerDigits = String(Math.trunc(amount)).length;

        if (integerDigits >= 3 + (format.minGroupingDigits ?? 1))
          expect(total, `total "${total}"`).toMatch(format.group);
        else
          expect(total, `"${total}": ${integerDigits} digits are not grouped in ${ctx.locale}`).not.toMatch(
            format.group,
          );
      });
    },
  );

  test('dates follow the market format', { tag: '@I18N-03' }, async ({ tablesPage, ctx }) => {
    await tablesPage.open();
    for (const date of await tablesPage.columnTexts('date')) {
      expect(date.trim(), `date "${date}"`).toMatch(DATE_FORMAT[ctx.market]);
    }
  });
});
