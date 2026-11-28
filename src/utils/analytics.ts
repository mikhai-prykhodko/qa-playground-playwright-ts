import type { Page } from '@playwright/test';

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: number;
}

export interface EcommerceEntry {
  event: string;
  ecommerce: { currency: string; value: number; items: AnalyticsItem[]; [key: string]: unknown };
}

/** Entries currently in window.dataLayer. Note: a full page load starts a new, empty dataLayer. */
export async function dataLayer(page: Page): Promise<Record<string, unknown>[]> {
  return page.evaluate(() => (window as unknown as { dataLayer?: Record<string, unknown>[] }).dataLayer ?? []);
}

/** Ecommerce events with a given name in the current page's dataLayer. */
export async function ecommerceEvents(page: Page, name: string): Promise<EcommerceEntry[]> {
  return (await dataLayer(page)).filter((e) => e.event === name) as unknown as EcommerceEntry[];
}

export async function eventNames(page: Page): Promise<string[]> {
  return (await dataLayer(page)).map((e) => e.event as string).filter(Boolean);
}

/**
 * Records every dataLayer push across page loads — like Google Tag Manager, which has
 * already SENT an event before the next page load wipes window.dataLayer.
 * Install before the first navigation; read `recorder.events` at any time.
 */
export async function recordDataLayer(page: Page): Promise<{ events: Record<string, unknown>[] }> {
  const recorder = { events: [] as Record<string, unknown>[] };

  await page.exposeFunction('__qaRecordDataLayer', (entry: Record<string, unknown>) => {
    recorder.events.push(entry);
  });
  await page.addInitScript(() => {
    const w = window as unknown as { dataLayer: unknown[]; __qaRecordDataLayer: (e: unknown) => void };
    const layer: unknown[] = [];
    const originalPush = layer.push.bind(layer);

    layer.push = (...entries: unknown[]) => {
      entries.forEach((e) => w.__qaRecordDataLayer(JSON.parse(JSON.stringify(e))));

      return originalPush(...entries);
    };
    w.dataLayer = layer;
  });

  return recorder;
}
