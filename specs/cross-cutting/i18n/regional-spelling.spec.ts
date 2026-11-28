import { ESZETT, SWISS_SPELLINGS } from '@data/localization';
import { expect, test } from '@fixtures';
import { collectUiTexts, describeTexts, type UiText } from '@utils/i18n';

/**
 * Regional German: Switzerland never writes "ß" (Strasse, Grösse), Germany and Austria do
 * (Straße, Größe). One shared German dictionary gets this wrong for somebody.
 * Covers UI texts AND catalog content (product descriptions).
 */
test.describe('Regional German spelling', { tag: ['@i18n', '@market'] }, () => {
  test.use({ acceptCookies: false, loggedInAs: 'standard' }); // cookie banner and checkout have relevant words

  test.beforeEach(async ({ ctx }) => {
    test.skip(ctx.lang !== 'de', 'Only German has regional spelling variants here');
  });

  test(
    'spelling matches the market (ß in DE/AT, ss in CH)',
    { tag: '@I18N-07' },
    async ({ page, ctx, shopping, shopPage, productPage, checkoutPage }) => {
      const texts: UiText[] = [];
      const collect = async () => texts.push(...(await collectUiTexts(page, { includeContent: true })));

      await test.step('collect texts: cookie banner and forms', async () => {
        await page.goto(`${ctx.market}/${ctx.lang}/forms`);
        await collect();
      });

      await test.step('collect texts: every product page (options, colours, descriptions)', async () => {
        await shopping.openShop();
        for (const id of await shopPage.productIds()) {
          await productPage.openProduct(id);
          await collect();
        }
      });

      await test.step('collect texts: the checkout form', async () => {
        await shopping.openShop();
        await shopping.addAnyInStockProduct();
        await checkoutPage.open();
        await collect();
      });

      await test.step('collect texts: a native dialog', async () => {
        await page.goto(`${ctx.market}/${ctx.lang}/dialogs`);
        page.once('dialog', (d) => {
          texts.push({ text: d.message(), source: 'dialog', where: 'window.prompt' });

          return d.dismiss();
        });
        await page.getByTestId('prompt-button').click();
      });

      const wrong =
        ctx.market === 'ch'
          ? texts.filter((t) => ESZETT.test(t.text)) // Swiss German: no ß at all
          : texts.filter((t) => SWISS_SPELLINGS.test(t.text)); // DE/AT: no Swiss "ss" spellings
      const unique = [...new Map(wrong.map((t) => [t.text, t])).values()];

      await test.step(`no ${ctx.market === 'ch' ? '"ß"' : 'Swiss "ss" spelling'} in ${texts.length} texts`, async () => {
        expect(unique, `Wrong regional spelling for ${ctx.market.toUpperCase()}:\n${describeTexts(unique)}`).toEqual(
          [],
        );
      });
    },
  );
});
