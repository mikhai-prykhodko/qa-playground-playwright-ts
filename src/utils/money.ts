/** Browsers and Node can use different space characters in currency formats. */
export function normalizeSpaces(text: string): string {
  return text.replace(/[   ]/g, ' ').replace(/[’]/g, "'").trim();
}

export function formatMoney(amount: number, locale: string, currency: string): string {
  return normalizeSpaces(new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount));
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** VAT portion contained in a gross price. */
export const vatOf = (gross: number, ratePercent: number) => round2(gross - gross / (1 + ratePercent / 100));

/** Rounds to a step (0.05 for CHF cash rounding) using integer cents: 59.925 → 59.95. */
export function roundToStep(amount: number, step: number): number {
  const stepCents = Math.round(step * 100);

  return (Math.round(Math.round(amount * 100) / stepCents) * stepCents) / 100;
}
