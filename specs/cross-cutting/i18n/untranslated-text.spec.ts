import type { Page } from '@playwright/test';

import { L10N_PAGES, SAME_AS_ENGLISH } from '@data/localization';
import { expect, test } from '@fixtures';
import { collectUiTexts, describeTexts, type UiText } from '@utils/i18n';
import { idSuffix } from '@utils/test-id';

/**
 * Untranslated text: render each page in English (uk/en) and in the project's language,
 * and report strings that are IDENTICAL in both — English left over in German, French, Italian.
 * Words that are legitimately the same (brands, "Shop", "Min") are allowlisted in test data.
 */
async function uiTexts(page: Page, url: string): Promise<UiText[]> {
  await page.goto(url);
  await expect(page.getByTestId('page-title')).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);

  return collectUiTexts(page);
}

test.describe('No English left in translated pages', { tag: ['@i18n', '@market'] }, () => {
  test.beforeEach(async ({ ctx }) => {
    test.skip(ctx.lang === 'en', 'English is the reference language');
  });

  for (const path of L10N_PAGES) {
    test(`/${path || 'home'}`, { tag: `@I18N-15-${idSuffix(path)}` }, async ({ page, context, ctx }) => {
      const translated = await uiTexts(page, `${ctx.market}/${ctx.lang}${path ? `/${path}` : ''}`);

      const englishPage = await context.newPage();
      const english = new Set((await uiTexts(englishPage, `uk/en${path ? `/${path}` : ''}`)).map((t) => t.text));

      await englishPage.close();

      const allowed = new Set(SAME_AS_ENGLISH[ctx.lang]);
      const untranslated = translated.filter((t) => english.has(t.text) && !allowed.has(t.text));

      expect(untranslated, `Still in English (${ctx.lang}):\n${describeTexts(untranslated)}`).toEqual([]);
    });
  }
});
