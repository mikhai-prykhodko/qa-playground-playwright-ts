import type { Locator, Page } from '@playwright/test';

/**
 * Page-wide accessibility checks for what axe-core does not test. They know nothing about the
 * page they run on — every page of the site goes through the same checks. Each returns a list
 * of problems in plain words; empty means "accessible".
 */
export type WcagCheck =
  | 'placeholder-as-label'
  | 'autocomplete'
  | 'required-announced'
  | 'alt-text-quality'
  | 'clickable-not-focusable'
  | 'heading-order'
  | 'link-purpose'
  | 'new-window-warning'
  | 'auto-updating-content'
  | 'reduced-motion'
  | 'reflow';

export const WCAG_CHECKS: Record<WcagCheck, { id: string; wcag: string; title: string }> = {
  'placeholder-as-label': {
    id: 'WCAG-01',
    wcag: '3.3.2',
    title: 'fields have a visible label, not just a placeholder',
  },
  autocomplete: { id: 'WCAG-02', wcag: '1.3.5', title: 'personal-data fields declare autocomplete' },
  'required-announced': { id: 'WCAG-03', wcag: '3.3.2', title: 'fields marked * are required for assistive tech too' },
  'alt-text-quality': { id: 'WCAG-04', wcag: '1.1.1', title: 'alt texts describe, decorative images are hidden' },
  'clickable-not-focusable': { id: 'WCAG-05', wcag: '2.1.1', title: 'everything clickable is keyboard-focusable' },
  'heading-order': { id: 'WCAG-06', wcag: '1.3.1', title: 'heading levels are not skipped' },
  'link-purpose': { id: 'WCAG-07', wcag: '2.4.4', title: 'link texts say where they go' },
  'new-window-warning': { id: 'WCAG-08', wcag: '3.2.5', title: 'links opening a new tab say so' },
  'auto-updating-content': { id: 'WCAG-09', wcag: '2.2.2', title: 'auto-updating content can be paused' },
  'reduced-motion': { id: 'WCAG-10', wcag: '2.3.3', title: 'animations stop when reduced motion is preferred' },
  reflow: { id: 'WCAG-11', wcag: '1.4.10', title: 'no horizontal scrolling at 320px width' },
};

/** Checks that need special browser conditions, set up by the spec before the page opens. */
export const CHECK_ENV: Partial<
  Record<WcagCheck, { reducedMotion?: 'reduce'; viewport?: { width: number; height: number } }>
> = {
  'reduced-motion': { reducedMotion: 'reduce' },
  reflow: { viewport: { width: 320, height: 720 } },
};

const NEW_WINDOW_HINT =
  /(new (tab|window)|neue[nmr]? (tab|fenster)|nouvel(le)? (onglet|fenêtre)|nuova (scheda|finestra))/i;
const GENERIC_LINK = /^(click here|here|more|read more|link|hier|ici|qui|klicken sie hier|cliquez ici|clicca qui)$/i;

type Check = (page: Page, scope: Locator) => Promise<string[]>;

const CHECKS: Record<WcagCheck, Check> = {
  'placeholder-as-label': async (_page, scope) =>
    scope.locator('input[placeholder], textarea[placeholder]').evaluateAll((fields) =>
      fields
        .filter((f) => (f as HTMLElement).checkVisibility?.() ?? true)
        .filter((f) => !(f as HTMLInputElement).labels?.length && !f.getAttribute('aria-labelledby'))
        .map((f) => `field "${f.getAttribute('placeholder')}" only has a placeholder, no visible label`),
    ),

  autocomplete: async (_page, scope) =>
    scope.locator('input').evaluateAll((inputs) =>
      inputs
        .filter((i) => (i as HTMLElement).checkVisibility?.() ?? true)
        .filter((i) => {
          const type = i.getAttribute('type') ?? 'text';
          const hint = `${i.getAttribute('name') ?? ''} ${i.getAttribute('data-testid') ?? ''}`.toLowerCase();
          const personal =
            ['email', 'tel'].includes(type) ||
            /\b(full-?name|first-?name|last-?name|fullname|name|street|city|postal|zip)\b/.test(hint);
          const ac = i.getAttribute('autocomplete');

          return personal && (!ac || ac === 'off');
        })
        .map((i) => `personal-data field "${i.getAttribute('name') ?? i.getAttribute('type')}" has no autocomplete`),
    ),

  'required-announced': async (_page, scope) =>
    scope.locator('label').evaluateAll((labels) =>
      labels.flatMap((label) => {
        const control = (label as HTMLLabelElement).control as HTMLInputElement | null;

        if (!control || !/\*/.test(label.textContent ?? '')) return [];

        const required = control.required || control.getAttribute('aria-required') === 'true';

        return required ? [] : [`"${label.textContent?.trim()}" is marked * but not required for assistive technology`];
      }),
    ),

  'alt-text-quality': async (_page, scope) =>
    scope.locator('img[alt]').evaluateAll((imgs) =>
      imgs.flatMap((img) => {
        const alt = img.getAttribute('alt') ?? '';

        if (/\.(jpe?g|png|gif|svg|webp)$/i.test(alt)) return [`alt="${alt}" is a file name`];

        if (/\b(decorative|spacer|divider|ornament)\b/i.test(alt))
          return [`decorative image is announced as "${alt}" (should be alt="")`];

        return [];
      }),
    ),

  'clickable-not-focusable': async (_page, scope) =>
    scope.locator('*').evaluateAll((els) =>
      els
        .filter((el) => getComputedStyle(el).cursor === 'pointer')
        .filter(
          (el) =>
            !el.closest(
              'a[href], button, input, select, textarea, label, summary, [role="option"], [role="menuitem"], [tabindex]:not([tabindex="-1"])',
            ),
        )
        .filter((el) => !(el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer')) // report the outermost only
        .map(
          (el) =>
            `"${(el.textContent ?? '').trim().slice(0, 50)}" is clickable but cannot be reached with the keyboard`,
        ),
    ),

  'heading-order': async (_page, scope) =>
    scope.locator('h1, h2, h3, h4, h5, h6').evaluateAll((headings) => {
      const problems: string[] = [];

      let previous = 1;
      for (const h of headings) {
        if (!((h as HTMLElement).checkVisibility?.() ?? true)) continue;

        const level = Number(h.tagName[1]);

        if (level > previous + 1)
          problems.push(`heading level jumps from h${previous} to h${level}: "${h.textContent?.trim()}"`);

        previous = level;
      }

      return problems;
    }),

  'link-purpose': async (_page, scope) =>
    scope.locator('a[href]').evaluateAll((links, generic) => {
      const re = new RegExp(generic, 'i');

      return links
        .filter((a) => re.test((a.textContent ?? '').trim()))
        .map((a) => `link text "${a.textContent?.trim()}" does not say where it goes`);
    }, GENERIC_LINK.source),

  'new-window-warning': async (_page, scope) =>
    scope.locator('a[target="_blank"]').evaluateAll((links, hint) => {
      const re = new RegExp(hint, 'i');

      return links
        .filter(
          (a) =>
            !re.test(`${a.textContent ?? ''} ${a.getAttribute('aria-label') ?? ''} ${a.getAttribute('title') ?? ''}`),
        )
        .map((a) => `"${a.textContent?.trim()}" opens a new tab without saying so`);
    }, NEW_WINDOW_HINT.source),

  // Watches the page for 7s. WCAG 2.2.2 applies to content that updates on its own for MORE than
  // 5 seconds (a 3-second countdown is fine): such content needs a pause control.
  'auto-updating-content': async (page, scope) => {
    const changes = await scope.evaluate(async (root) => {
      const seen = new Map<Element, number[]>();
      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          const el = (m.target.nodeType === Node.TEXT_NODE ? m.target.parentElement : (m.target as Element)) ?? null;

          if (el) seen.set(el, [...(seen.get(el) ?? []), performance.now()]);
        }
      });
      const start = performance.now();

      observer.observe(root, { subtree: true, childList: true, characterData: true });
      await new Promise((r) => setTimeout(r, 7000));
      observer.disconnect();

      // Changed repeatedly AND still changing after 5s → it keeps updating on its own.
      return [...seen]
        .filter(([, times]) => times.length >= 2 && times[times.length - 1] - start > 5000)
        .map(([el]) => (el.textContent ?? '').trim().slice(0, 50));
    });

    if (!changes.length) return [];

    const pause = await page.getByRole('button', { name: /pause|stop|anhalten|arrêter|ferma/i }).count();

    return pause ? [] : changes.map((text) => `"${text}" updates on its own and cannot be paused`);
  },

  'reduced-motion': async (page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity)
        .map((a) => {
          const el = (a.effect as KeyframeEffect).target as Element | null;

          return `"${(el?.textContent ?? '').trim().slice(0, 40)}" keeps animating although reduced motion is preferred`;
        }),
    ),

  reflow: async (page) =>
    page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - window.innerWidth;

      if (overflow <= 1) return [];

      // The innermost elements that stick out (anywhere on the page, not only in <main>): those
      // are the cause, their ancestors only stick out because of them.
      // Content inside its own scroll/clip container (e.g. a swipeable nav strip) does not widen the page.
      const clipped = (el: Element) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowX !== 'visible') return true;
        }

        return false;
      };
      const sticksOut = (el: Element) => el.getBoundingClientRect().right > window.innerWidth + 1 && !clipped(el);
      const culprits = [...document.body.querySelectorAll('*')]
        .filter((el) => sticksOut(el) && ![...el.children].some(sticksOut))
        .slice(0, 3)
        .map((el) => {
          const id = el.getAttribute('data-testid') ?? el.getAttribute('name') ?? el.id;
          const text = (el.textContent ?? '').trim().slice(0, 30);

          return `<${el.tagName.toLowerCase()}${id ? ` "${id}"` : ''}> ${Math.round(el.getBoundingClientRect().right)}px${text ? ` "${text}"` : ''}`;
        });

      return [
        `page scrolls horizontally by ${overflow}px at ${window.innerWidth}px width${culprits.length ? `; sticking out: ${culprits.join(', ')}` : ''}`,
      ];
    }),
};

export async function runWcagCheck(name: WcagCheck, page: Page, scope: Locator): Promise<string[]> {
  return CHECKS[name](page, scope);
}
