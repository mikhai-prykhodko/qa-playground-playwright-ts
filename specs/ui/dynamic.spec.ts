import { test, expect } from '@fixtures';

/**
 * No fixed sleeps anywhere: every wait is an auto-retrying assertion.
 */
test.describe('Dynamic content', () => {
  test.beforeEach(async ({ dynamicPage }) => {
    await dynamicPage.open();
  });

  test('waits for a random-length loading process', { tag: '@smoke' }, async ({ dynamicPage }) => {
    await dynamicPage.startLoading.click();

    await expect(dynamicPage.spinner).toBeVisible();
    await expect(dynamicPage.startLoading).toBeDisabled();
    await expect(dynamicPage.loadedText).toBeVisible({ timeout: 5_000 });
    await expect(dynamicPage.spinner).toBeHidden();
  });

  test('element that is added to the DOM after a delay', async ({ dynamicPage }) => {
    await expect(dynamicPage.appearedText).toBeAttached({ timeout: 4_000 });
  });

  test('button becomes enabled after a countdown', async ({ dynamicPage }) => {
    await expect(dynamicPage.countdownButton).toBeDisabled();
    await expect(dynamicPage.countdownButton).toBeEnabled({ timeout: 5_000 });

    await dynamicPage.countdownButton.click();
    await expect(dynamicPage.countdownResult).toBeVisible();
  });

  test('button with random id is found by structure, not by id', async ({ dynamicPage, page }) => {
    const idBefore = await dynamicPage.randomIdButton.getAttribute('id');

    await dynamicPage.randomIdButton.click();
    await dynamicPage.randomIdButton.click();
    await expect(dynamicPage.randomIdCounter).toContainText('2');

    await page.reload();
    expect(await dynamicPage.randomIdButton.getAttribute('id')).not.toBe(idBefore);
  });

  test('toast appears and disappears on its own', async ({ dynamicPage }) => {
    await dynamicPage.showToast.click();

    await expect(dynamicPage.toast).toBeVisible();
    await expect(dynamicPage.toast).toBeHidden({ timeout: 5_000 });
  });

  test('constantly re-rendered element can still be asserted', async ({ dynamicPage }) => {
    // The <p> is re-mounted every second; locators are re-resolved, so this is safe.
    const first = Number(await dynamicPage.ticker.getAttribute('data-tick'));
    await expect
      .poll(async () => Number(await dynamicPage.ticker.getAttribute('data-tick')), { timeout: 4_000 })
      .toBeGreaterThan(first + 1);
  });
});
