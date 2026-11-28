import type { Page } from '@playwright/test';

export interface UiText {
  text: string;
  /** "text", or the attribute it came from: "placeholder", "aria-label", "title", "alt". */
  source: string;
  /** Short CSS-like path of the element, for readable failure messages. */
  where: string;
}

export interface CollectOptions {
  /** Include catalog content (data-i18n="content"), e.g. product descriptions. Default: false. */
  includeContent?: boolean;
  /** Include content in another language (lang="en" inside a German page). Default: false. */
  includeOtherLanguages?: boolean;
}

/**
 * Collects the user-facing text of the current page — visible text nodes AND the attributes
 * people (and screen readers) see: placeholder, aria-label, title, alt.
 *
 * Skipped, because it is not UI text that the dictionary should translate:
 * - anything inside translate="no" (names, user reviews, codes, the brand)
 * - catalog content marked data-i18n="content" (unless includeContent)
 * - sections in another language, marked with lang="…" (unless includeOtherLanguages)
 * - hidden elements, <script>/<style>/<svg>, iframes (third-party content)
 * - strings without two letters in a row, and plain numbers / prices / dates
 */
export async function collectUiTexts(page: Page, options: CollectOptions = {}): Promise<UiText[]> {
  return page.evaluate(
    ({ includeContent, includeOtherLanguages }) => {
      const pageLang = document.documentElement.lang;
      const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'IFRAME', 'TEMPLATE']);
      const ATTRIBUTES = ['placeholder', 'aria-label', 'title', 'alt'];
      const NUMERIC = /^[\p{Sc}A-Z]{0,3}\s?[-+−]?[\d.,'’\s  /:%×]+\s?[\p{Sc}A-Z]{0,3}$/u;

      const excluded = (el: Element | null): boolean => {
        for (let e = el; e; e = e.parentElement) {
          if (SKIP_TAGS.has(e.tagName.toUpperCase())) return true;

          if (e.getAttribute('translate') === 'no') return true;

          if (!includeContent && e.getAttribute('data-i18n') === 'content') return true;

          const lang = e.getAttribute('lang');

          if (!includeOtherLanguages && lang && e !== document.documentElement && lang !== pageLang) return true;
        }

        return false;
      };
      const visible = (el: Element) => (el as HTMLElement).checkVisibility?.({ visibilityProperty: true }) ?? true;
      const where = (el: Element) => {
        const parts: string[] = [];

        for (let e: Element | null = el; e && parts.length < 3 && e !== document.body; e = e.parentElement) {
          const id = e.getAttribute('data-testid');

          parts.unshift(id ? `${e.tagName.toLowerCase()}[data-testid=${id}]` : e.tagName.toLowerCase());
        }

        return parts.join(' > ');
      };
      const meaningful = (t: string) => /\p{L}{2,}/u.test(t) && !NUMERIC.test(t);

      const out: { text: string; source: string; where: string }[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
        // <option>s report as invisible while the list is closed, but users see them: judge by the <select>
        const target = el?.closest('select') ?? el;

        if (!el || !target || !text || !meaningful(text) || excluded(el) || !visible(target)) continue;

        out.push({ text, source: 'text', where: where(el) });
      }
      for (const el of document.body.querySelectorAll(ATTRIBUTES.map((a) => `[${a}]`).join(','))) {
        if (excluded(el) || !visible(el)) continue;

        for (const attr of ATTRIBUTES) {
          const value = el.getAttribute(attr)?.trim();

          if (value && meaningful(value)) out.push({ text: value, source: attr, where: where(el) });
        }
      }

      return out;
    },
    { includeContent: !!options.includeContent, includeOtherLanguages: !!options.includeOtherLanguages },
  );
}

/** Pseudo-localized strings look like "[!! Wárénkórb~~ !!]". */
export const isPseudoLocalized = (text: string) => text.includes('[!!') && text.includes('!!]');

export const describeTexts = (texts: UiText[]) =>
  texts.map((t) => `  ${t.source.padEnd(10)} "${t.text}"  ← ${t.where}`).join('\n');
