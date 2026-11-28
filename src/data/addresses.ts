import type { Address } from '@pages/CheckoutPage';

import type { MarketCode } from './markets';

export const ADDRESSES: Record<MarketCode, Address> = {
  ch: { street: 'Bahnhofstrasse 1', postal: '8001', city: 'Zürich' },
  de: { street: 'Unter den Linden 5', postal: '10117', city: 'Berlin' },
  at: { street: 'Stephansplatz 3', postal: '1010', city: 'Wien' },
  uk: { street: '10 Downing Street', postal: 'SW1A 2AA', city: 'London' },
};
