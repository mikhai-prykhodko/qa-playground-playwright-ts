import { expect, test } from '@fixtures';

/**
 * No fixed sleeps anywhere: every wait is an auto-retrying assertion.
 */
test.describe('Dynamic content', () => {
  test.beforeEach(async ({ dynamicPage }) => {
    await dynamicPage.open();
  });

  test('waits for a random-length loading process', { tag: ['@DYN-01', '@smoke'] }, async ({ dynamicPage }) => {
    await test.step('start: spinner shown, the button is disabled', async () => {
      await dynamicPage.startLoading.click();
      await expect(dynamicPage.spinner).toBeVisible();
      await expect(dynamicPage.startLoading).toBeDisabled();
    });

    await test.step('done: the text appears, the spinner goes', async () => {
      await expect(dynamicPage.loadedText).toBeVisible({ timeout: 5_000 });
      await expect(dynamicPage.spinner).toBeHidden();
    });
  });

  test('element that is added to the DOM after a delay', { tag: '@DYN-02' }, async ({ dynamicPage }) => {
    await expect(dynamicPage.appearedText).toBeAttached({ timeout: 4_000 });
  });

  test('button becomes enabled after a countdown', { tag: '@DYN-03' }, async ({ dynamicPage }) => {
    await test.step('disabled during the countdown, enabled after it', async () => {
      await expect(dynamicPage.countdownButton).toBeDisabled();
      await expect(dynamicPage.countdownButton).toBeEnabled({ timeout: 5_000 });
    });

    await test.step('clicking it shows the result', async () => {
      await dynamicPage.countdownButton.click();
      await expect(dynamicPage.countdownResult).toBeVisible();
    });
  });

  test('button with random id is found by structure, not by id', { tag: '@DYN-04' }, async ({ dynamicPage, page }) => {
    await expect(dynamicPage.randomIdButton).toHaveAttribute('id', /.+/);
    const idBefore = (await dynamicPage.randomIdButton.getAttribute('id')) ?? '';

    await test.step('two clicks count to 2', async () => {
      await dynamicPage.randomIdButton.click();
      await dynamicPage.randomIdButton.click();
      await expect(dynamicPage.randomIdCounter).toContainText('2');
    });

    await test.step('after a reload the id is different, the same locator still finds it', async () => {
      await page.reload();
      await expect(dynamicPage.randomIdButton).not.toHaveAttribute('id', idBefore);
    });
  });

  test('toast appears and disappears on its own', { tag: '@DYN-05' }, async ({ dynamicPage }) => {
    await test.step('the toast appears', async () => {
      await dynamicPage.showToast.click();
      await expect(dynamicPage.toast).toBeVisible();
    });

    await test.step('and disappears on its own', async () => {
      await expect(dynamicPage.toast).toBeHidden({ timeout: 5_000 });
    });
  });

  test('constantly re-rendered element can still be asserted', { tag: '@DYN-06' }, async ({ dynamicPage }) => {
    // The <p> is re-mounted every second; locators are re-resolved, so this is safe.
    const first = Number(await dynamicPage.ticker.getAttribute('data-tick'));

    await expect
      .poll(async () => Number(await dynamicPage.ticker.getAttribute('data-tick')), { timeout: 4_000 })
      .toBeGreaterThan(first + 1);
  });
});
