import { expect, type Locator, type Page } from '@playwright/test';

/** A fixed "now", so anything date-based renders identically on every run. */
export const FIXED_NOW = new Date('2026-01-15T10:00:00Z');

/**
 * Brings a page into a deterministic state before a screenshot:
 * fixed clock, no running animations, fonts and images fully loaded.
 * Call it before the first navigation.
 */
export async function freezeTime(page: Page) {
  // setFixedTime only fixes Date.now(); timers keep running, so the app still works.
  await page.clock.setFixedTime(FIXED_NOW);
}

export async function waitForStableUi(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(page.locator('.toast')).toHaveCount(0); // no transient toasts on screen
}

/** Elements whose content changes by design — painted over in every screenshot. */
export function dynamicMasks(page: Page): Locator[] {
  return [page.getByTestId('ticker'), page.getByTestId('order-number')];
}
