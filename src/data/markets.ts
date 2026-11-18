/**
 * Expected behaviour per market — written independently from the app
 * source, so the tests act as a specification rather than a mirror.
 */
export type MarketCode = 'ch' | 'de' | 'at' | 'uk';
export type Lang = 'en' | 'de' | 'fr' | 'it';

export interface MarketData {
  code: MarketCode;
  name: string;
  locale: (lang: Lang) => string;
  languages: Lang[];
  currency: string;
  vatRate: number;
  phonePrefix: string;
  privacyLaw: string;
  postal: { valid: string[]; invalid: string[] };
  payments: string[];
  shippingFee: number;
  freeShippingFrom: number;
  products: { visible: string[]; hidden: string[]; outOfStock: string[] };
  /** Gross prices of a few products used in cart calculations. */
  prices: { 'p-bottle': number; 'p-backpack': number };
}

export const MARKETS: Record<MarketCode, MarketData> = {
  ch: {
    code: 'ch',
    name: 'Switzerland',
    locale: (lang) => `${lang}-CH`,
    languages: ['de', 'fr', 'it'],
    currency: 'CHF',
    vatRate: 8.1,
    phonePrefix: '+41',
    privacyLaw: 'revDSG',
    postal: { valid: ['8001', '1201', '6900'], invalid: ['0123', '80011', 'ABCD'] },
    payments: ['card', 'twint', 'invoice'],
    shippingFee: 9.9,
    freeShippingFrom: 100,
    products: {
      visible: ['p-backpack', 'p-bottle', 'p-knife', 'p-chocolate', 'p-tea', 'p-jacket'],
      hidden: ['p-pretzel'],
      outOfStock: ['p-tea'],
    },
    prices: { 'p-bottle': 24.9, 'p-backpack': 89.9 },
  },
  de: {
    code: 'de',
    name: 'Germany',
    locale: (lang) => `${lang}-DE`,
    languages: ['de'],
    currency: 'EUR',
    vatRate: 19,
    phonePrefix: '+49',
    privacyLaw: 'DSGVO',
    postal: { valid: ['10115', '80331'], invalid: ['1011', '101155', 'AB123'] },
    payments: ['card', 'klarna', 'paypal'],
    shippingFee: 4.95,
    freeShippingFrom: 50,
    products: {
      visible: ['p-backpack', 'p-bottle', 'p-knife', 'p-pretzel', 'p-jacket'],
      hidden: ['p-chocolate', 'p-tea'],
      outOfStock: [],
    },
    prices: { 'p-bottle': 19.99, 'p-backpack': 79.99 },
  },
  at: {
    code: 'at',
    name: 'Austria',
    locale: (lang) => `${lang}-AT`,
    languages: ['de'],
    currency: 'EUR',
    vatRate: 20,
    phonePrefix: '+43',
    privacyLaw: 'DSGVO',
    postal: { valid: ['1010', '8010'], invalid: ['0101', '10101', 'WIEN'] },
    payments: ['card', 'eps', 'paypal'],
    shippingFee: 5.9,
    freeShippingFrom: 60,
    products: {
      visible: ['p-backpack', 'p-bottle', 'p-knife', 'p-pretzel', 'p-jacket'],
      hidden: ['p-chocolate', 'p-tea'],
      outOfStock: [],
    },
    prices: { 'p-bottle': 21.99, 'p-backpack': 82.99 },
  },
  uk: {
    code: 'uk',
    name: 'United Kingdom',
    locale: (lang) => `${lang}-GB`,
    languages: ['en'],
    currency: 'GBP',
    vatRate: 20,
    phonePrefix: '+44',
    privacyLaw: 'UK GDPR',
    postal: { valid: ['SW1A 1AA', 'M1 1AE', 'EC1A1BB'], invalid: ['12345', 'SW1A', 'ABC DEF'] },
    payments: ['card', 'paypal'],
    shippingFee: 3.99,
    freeShippingFrom: 40,
    products: {
      visible: ['p-backpack', 'p-bottle', 'p-knife', 'p-tea', 'p-jacket'],
      hidden: ['p-chocolate', 'p-pretzel'],
      outOfStock: ['p-tea'],
    },
    prices: { 'p-bottle': 17.49, 'p-backpack': 69.99 },
  },
};
