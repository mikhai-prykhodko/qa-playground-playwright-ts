import type { Lang, MarketCode } from './markets';

/**
 * Localization rules per market/language — the expectations for the i18n tests.
 * Written from the business/linguistic rules, not copied from the app.
 */

/** Pages checked by the localization tests (relative to /{market}/{lang}/). */
export const L10N_PAGES = [
  '',
  'login',
  'forms',
  'dynamic',
  'tables',
  'dialogs',
  'shop',
  'cart',
  'info/privacy',
  'shop/p-unknown',
];

/**
 * Words that are legitimately identical in English and the target language.
 * Anything else found in both renderings is reported as untranslated.
 */
export const SAME_AS_ENGLISH: Record<Lang, string[]> = {
  en: [],
  // "QA Playground" is the brand (home page h1)
  de: [
    'QA Playground',
    'Name',
    'Shop',
    'Frames & Shadow DOM',
    'Min',
    'Max',
    'Status',
    'Outdoor',
    'Legacy',
    'Sport',
    'Filter',
    'Team',
    'TWINT',
    'PayPal',
    'Klarna',
  ],
  fr: [
    'QA Playground',
    'Frames & Shadow DOM',
    'Min',
    'Max',
    'Menu',
    'Date',
    'Actions',
    'Contact',
    'Description',
    'Volume',
    'Total',
    'Sport',
    'Filtres',
    'Images',
    'TWINT',
    'PayPal',
    'Klarna',
  ],
  it: [
    'QA Playground',
    'Austria',
    'Home',
    'Frames & Shadow DOM',
    'Min',
    'Max',
    'Menu',
    'Password',
    'Outdoor',
    'Legacy',
    'Sport',
    'Staff',
    'Privacy',
    'TWINT',
    'PayPal',
    'Klarna',
  ],
};

/** German regional spelling: Switzerland never writes ß; Germany and Austria do. */
export const SWISS_SPELLINGS = /\b(grösse\w*|einheitsgrösse|strasse|schliessen|heiss\w*|gemäss|weiss)\b/i;
export const ESZETT = /ß/;

/**
 * How money must look, per market and language (independent of any formatting library).
 * minGroupingDigits (Unicode CLDR): Italian only inserts a thousands separator from 5 integer
 * digits on — "3861" but "38’610". Most locales group from 4 digits ("3’861").
 */
export const MONEY_FORMAT: Record<string, { pattern: RegExp; group: RegExp; minGroupingDigits?: number }> = {
  'ch-de': { pattern: /^CHF\s?[\d’']+\.\d{2}$/, group: /\d[’']\d{3}/ },
  'ch-it': { pattern: /^CHF\s?[\d’']+\.\d{2}$/, group: /\d[’']\d{3}/, minGroupingDigits: 2 },
  'ch-fr': { pattern: /^[\d’'\s  ]+[.,]\d{2}\s?CHF$/, group: /\d[’'\s  ]\d{3}/ },
  'de-de': { pattern: /^[\d.]+,\d{2}\s?€$/, group: /\d\.\d{3}/ },
  'at-de': { pattern: /^€\s?[\d.\s ]+,\d{2}$/, group: /\d[.\s ]\d{3}/ },
  'uk-en': { pattern: /^£[\d,]+\.\d{2}$/, group: /\d,\d{3}/ },
};

/** Short date format per market: day.month.year everywhere except the UK (day/month/year). */
export const DATE_FORMAT: Record<MarketCode, RegExp> = {
  ch: /^\d{2}\.\d{2}\.\d{4}$/,
  de: /^\d{2}\.\d{2}\.\d{4}$/,
  at: /^\d{2}\.\d{2}\.\d{4}$/,
  uk: /^\d{2}\/\d{2}\/\d{4}$/,
};

/** Glossary: the same concept must use the same word everywhere it appears. */
export const GLOSSARY: Record<Lang, { cart: RegExp; checkout: RegExp }> = {
  en: { cart: /cart/i, checkout: /checkout/i },
  de: { cart: /warenkorb/i, checkout: /kasse/i },
  fr: { cart: /panier/i, checkout: /caisse/i },
  it: { cart: /carrello/i, checkout: /cassa/i },
};
