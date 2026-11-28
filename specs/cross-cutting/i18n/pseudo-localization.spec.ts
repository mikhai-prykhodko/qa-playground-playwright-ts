import type { Page } from '@playwright/test';

import { L10N_PAGES } from '@data/localization';
import { expect, test } from '@fixtures';
import { collectUiTexts, describeTexts, isPseudoLocalized } from '@utils/i18n';
import { idSuffix } from '@utils/test-id';

/**
 * Pseudo-localization (?pseudo=1): the app renders every dictionary string as
 * "[!! Wárénkórb~~ !!]". Any user-facing text WITHOUT the brackets bypassed the dictionary,
 * i.e. it is hardcoded and would stay untranslated in every language.
 * Runs on the reference market only — hardcoding is a code problem, not a market problem.
 */
async function openPseudo(page: Page, url: string) {
  await page.goto(`${url}${url.includes('?') ? '&' : '?'}pseudo=1`);
  await expect(page.getByTestId('page-title')).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

test.describe('Pseudo-localization: no hardcoded UI text', { tag: '@i18n' }, () => {
  for (const path of L10N_PAGES) {
    test(`/${path || 'home'}`, { tag: `@I18N-04-${idSuffix(path)}` }, async ({ page, ctx }) => {
      await openPseudo(page, `${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);

      const hardcoded = (await collectUiTexts(page)).filter((t) => !isPseudoLocalized(t.text));

      expect(hardcoded, `Hardcoded text (not from the dictionary):\n${describeTexts(hardcoded)}`).toEqual([]);
    });
  }

  test(
    'product page, including tabs and reviews',
    { tag: '@I18N-05' },
    async ({ page, ctx, shopPage, productPage }) => {
      await openPseudo(page, `${ctx.market}/${ctx.lang}/shop`);
      const [id] = await shopPage.productIds();

      await openPseudo(page, `${ctx.market}/${ctx.lang}/shop/${id}`);
      for (const tab of ['specs', 'reviews'] as const) await productPage.tab(tab).click();

      const hardcoded = (await collectUiTexts(page)).filter((t) => !isPseudoLocalized(t.text));

      expect(hardcoded, `Hardcoded text:\n${describeTexts(hardcoded)}`).toEqual([]);
    },
  );

  test(
    'messages that only appear after an action are translated too',
    { tag: '@I18N-06' },
    async ({ page, ctx, loginPage, formsPage, shopPage }) => {
      const check = async (state: string) => {
        const hardcoded = (await collectUiTexts(page)).filter((t) => !isPseudoLocalized(t.text));

        expect(hardcoded, `${state}:\n${describeTexts(hardcoded)}`).toEqual([]);
      };

      await openPseudo(page, `${ctx.market}/${ctx.lang}/login`);
      // In pseudo mode every accessible name is "[!! … !!]", so locators by translated name
      // (loginPage.submit = role + "Anmelden") cannot match — use the language-independent test id.
      await page.getByTestId('login-submit').click(); // empty → validation error
      await expect(loginPage.error).toBeVisible();
      await check('login error');

      await openPseudo(page, `${ctx.market}/${ctx.lang}/forms`);
      await formsPage.submitButton.click(); // required-field errors
      await check('form validation errors');

      await openPseudo(page, `${ctx.market}/${ctx.lang}/shop?min=999999`);
      await expect(shopPage.empty).toBeVisible();
      await check('shop empty state');
    },
  );
});
