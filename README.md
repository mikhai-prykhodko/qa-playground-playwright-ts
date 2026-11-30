# QA Playground · Playwright + TypeScript

[![CI](https://github.com/mikhai-prykhodko/qa-playground-playwright-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/mikhai-prykhodko/qa-playground-playwright-ts/actions/workflows/ci.yml)

UI test automation framework for the [QA Playground](https://github.com/mikhai-prykhodko/qa-playground)
demo shop, a multi-market (CH / DE / AT / UK), multi-language web app.

📊 **Latest test report:** `https://mikhai-prykhodko.github.io/qa-playground-playwright-ts/`

## Quick start

Requirements: Node 22 and Docker. The app under test is **not** built here. Tests run against the
versioned Docker image pinned in `package.json`:

```json
"appUnderTest": { "image": "ghcr.io/mikhai-prykhodko/qa-playground", "version": "1.0.0" }
```

```bash
npm install
npx playwright install
npx playwright test          # starts the pinned app image on :4173, runs all tests, stops it
```

## Local settings (.env)

```bash
cp .env.example .env
```

`.env` holds your local settings: app mode, image, port and test users. It's git-ignored.
[.env.example](.env.example) documents every variable. Variables set in your shell override the
file, so one-off runs like `BASE_URL=… npx playwright test` still work. CI doesn't use the file.

## Choosing the app under test

| How | Command | When |
|---|---|---|
| Deployed app (default with `.env`) | `npx playwright test` | Local runs, against https://mikhai-prykhodko.github.io/qa-playground |
| Pinned image | `BASE_URL= npx playwright test` | CI, and when the run must match a release exactly |
| Another image | `BASE_URL= APP_IMAGE=ghcr.io/mikhai-prykhodko/qa-playground:edge npx playwright test` | Try unreleased app changes (`edge`), or a local build (`qa-playground:local`) |
| Local source | `BASE_URL= APP_MODE=source npx playwright test` | Change the app and the tests together. Builds `../qa-playground` (override with `APP_DIR`). |
| Any running instance | `BASE_URL=http://localhost:5173 npx playwright test` | e.g. the app's dev server |

`BASE_URL=` (empty) switches off the deployed default from `.env` for one run.

Before the tests start, the run prints which build it's testing, read from the app's `/version.json`.

**Upgrading the app version:** change `appUnderTest.version` in a pull request. CI then runs the
whole suite against the new image before it's merged, the same way you'd review a dependency bump.

## Structure

```
qa-playground-playwright-ts/
├── playwright.config.ts         # market × browser project matrix, app under test, reporters
├── scripts/visual-docker.sh     # visual tests in the Playwright Linux image
├── scripts/run-tests-by-id.mjs  # npm run t -- <ID>
├── scripts/check-test-ids.mjs   # every test has a unique id (CI)
├── eslint.config.mjs            # lint rules; .prettierrc: formatting
├── Makefile                     # shortcuts: make t ID=CART-01, make check, …
├── src/
│   ├── fixtures/test.ts       # custom test(): market options, storage seeding, pages, flows
│   ├── flows/                 # business steps across pages: ShoppingFlow, CheckoutFlow
│   ├── pages/                 # page objects (BasePage + one per page)
│   ├── components/            # component objects (BaseComponent + header, cards, cart lines…)
│   ├── data/                  # market business rules, i18n texts, users, addresses
│   └── utils/                 # money/VAT/rounding, analytics recorder, visual helpers
└── specs/
    ├── e2e/                   # JOURNEYS: several pages, business outcome   @journey
    │   ├── purchase/          #   guest purchase (also on mobile), deep link, recovery
    │   ├── cart/              #   variants & merging, free shipping, persistence across tabs
    │   ├── account/           #   login redirect, locked user, logout mid-checkout
    │   └── multi-market/      #   language/market switching, purchase per market
    ├── features/              # ONE page or component in depth
    │   ├── shop/  product/  cart/  checkout/  auth/  navigation/  search/  legacy/
    │   ├── locators/          #   one spec per locator strategy (role, CSS, XPath, layout, filters)
    │   └── playground/        #   forms, dynamic, tables, frames, dialogs (the tricky pages)
    └── cross-cutting/         # qualities across the site
        └── a11y/  analytics/  i18n/  network/  visual/
```

Three layers, three vocabularies:

| Layer | Reads like | Used by |
|---|---|---|
| **Flows** (`src/flows`) | `shopping.addProductWithOptions()`, `checkout.loginWhenAsked()` | journeys |
| **Page and component objects** | `cartPage.line(id).stepper.increaseButton` | features, and inside flows |
| **Playwright locators** | `getByTestId('quantity-input')` | page and component objects only |

## Running

The shortest way is `make` (run it alone to list all targets):

```bash
make t ID=CART-01                                   # one test by id
make chrome                                         # Chrome only, all markets (ID=… to narrow)
make t ID="A11Y-01 CHK-04" PROJECT=ch-de ARGS=--headed
make debug ID=CART-01                               # step through it in the inspector
make test PROJECT=uk-en APP=image                   # one market against the pinned release
make a11y APP=local                                 # accessibility tests against a local app build
make check                                          # typecheck, lint, format, test ids (as in CI)
```

| Variable | Meaning |
|---|---|
| `ID` | test id(s), space-separated |
| `PROJECT` | Playwright project(s): `ch-de`, `uk-en`, `firefox`, … |
| `APP` | app under test: empty = `.env` · `image` = pinned release · `local` = `qa-playground:local` · `source` = `../qa-playground` · or a URL |
| `ARGS` | any other Playwright option, e.g. `--headed --repeat-each=3` |

The same with npm and npx:

| Command | What runs |
|---|---|
| `npx playwright test` | everything (default: the deployed app from `.env`) |
| `npm run test:journeys` | `specs/e2e`: end-to-end journeys |
| `npm run test:features` | `specs/features`: page and component tests |
| `npm run test:critical` | `@critical`: the journeys that must never break, e.g. after a deploy |
| `npm run test:smoke` | `@smoke`: quick check, also run on the mobile project |
| `npx playwright test --project=uk-en` | one market |
| `npm run t -- CART-01` | one test by its id (see below) |
| `npx playwright test --ui` | interactive UI mode |

Tags: `@journey` (all of `specs/e2e`), `@critical`, `@smoke`, `@market` (runs once per market
project), `@a11y`, `@visual`, `@mobile`.

### Test ids

Every test has a unique id tag, like a test case key in Jira/Xray: `@<AREA>-<NN>`. It shows in the
HTML report (and is searchable there), in CI logs and in the known-issues registry.

```ts
test('charges shipping below the free-shipping threshold', { tag: '@CART-01' }, async ({ … }) => {
```

```bash
npm run t -- CART-01                         # one test, in every project it belongs to
npm run t -- CART-01 CHK-04 --project=ch-de  # several ids, any Playwright option
npm run t -- A11Y-01                         # all variants of a generated test
npm run t -- A11Y-01-help --headed           # one variant
npx playwright test --grep @CART-01          # the same without the helper
```

| Area | Prefix | | Area | Prefix |
|---|---|---|---|---|
| Journeys (`specs/e2e`) | `E2E` | | Shop, catalog | `SHOP` |
| Login | `AUTH` | | Product page | `PDP` |
| Cart | `CART` | | Search | `SRCH` |
| Checkout | `CHK` | | Header, footer, navigation | `NAV` |
| Forms page | `FORM` | | Tables page | `TBL` |
| Dynamic page | `DYN` | | Dialogs page | `DLG` |
| Frames page | `FRM` | | Legacy page | `LEG` |
| Locator techniques | `LOC` | | Localization | `I18N` |
| Accessibility (axe-core) | `A11Y` | | WCAG checks | `WCAG` |
| Analytics | `ANA` | | Products API | `API` |
| Visual | `VIS` | | | |

Tests generated in a loop get a readable suffix per variant: `@A11Y-01-cart` (page),
`@WCAG-06-help` (check 06 = heading order, on /help), `@VIS-01-ch-de` (market), `@AUTH-02-locked-user`.

Rules (`src/utils/test-id.ts`): ids are **stable**: never renumber, never reuse a deleted id,
because bug tickets and the known-issues registry point at them. A new test takes the next free
number of its area. `npm run lint:test-ids` (also in CI) fails when a test has no id, when two
tests share one, or when `known-issues.ts` references an id that doesn't exist.

## Locator strategies

The app mixes well-instrumented parts (test ids), accessible parts without test ids (search,
footer, images), and a **legacy page** with no ids, no labels and generated class names, like
real projects. The framework uses the most robust strategy each part allows:

| Rank | Strategy | Use when | Example in this repo | Demo spec |
|---|---|---|---|---|
| 1 | `getByRole` + name | Anything interactive or structural: buttons, links, headings, landmarks | `footer.column('Legal')`, `search.input`, `legacyPage.reorderButton(no)` | `locators/user-facing-locators` |
| 2 | `getByLabel` | Form fields with a label | `LoginPage.username` | `user-facing-locators` |
| 3 | `getByPlaceholder`, `getByAltText`, `getByTitle`, `getByText` | Inputs without a label, images, tooltips, plain content | search box, product images, payment badges, copyright | `user-facing-locators` |
| 4 | `getByTestId` | The team added stable test hooks | most page objects | everywhere |
| 5 | CSS: attributes, `:has()`, `:not()`, `:nth-child()`, combinators, `:text-is()` / `:has-text()` | No accessible name and no test id: legacy markup, third-party widgets | `LegacyPage.email` = `form[name="newsletter"] input[name="email"]` | `locators/css-selectors` |
| 6 | XPath: `following-sibling`, `ancestor`, a column found by its header | Tables and layouts where you must move sideways or up the DOM | `LegacyPage.orderCell(no, 'Total')` | `locators/xpath` |
| 7 | Layout: `:right-of()`, `:below()`, `:near()` | Label → value pairs with no markup relation (use sparingly, fragile on responsive layouts) | newsletter fields by caption | `locators/layout-selectors` |

Narrowing repeated elements: chaining, `filter({ hasText | hasNotText | has | hasNot })`,
`and()`, `or()`, then `nth()` / `first()` / `last()` only when order is the point of the test
(`locators/filters-and-chaining`).

Never use:
- **Generated class names.** `css-selectors` proves the chat widget's classes change on every load.
- **Absolute XPath** (`/html/body/div[2]/…`).
- **Text that comes from data you don't control.**

Where a page object uses CSS or XPath, the reason is written next to it (see `src/pages/LegacyPage.ts`).

## Accessibility tests (`specs/cross-cutting/a11y`)

Every page of the site (`src/data/site-pages.ts`, plus a product page found by discovery) goes
through the same generic checks. The tests don't know which pages have problems.

- **`accessibility.spec.ts`**: an axe-core scan per page (WCAG 2.0–2.2 A/AA). Violations are attached as
  `axe-violations.json`. Items axe can't decide ("incomplete") become a `needs manual review` annotation.
- **`wcag-checks.spec.ts`**: what axe-core does not test, as one test per check per page
  (`src/utils/a11y-checks.ts`):

| Check | WCAG | Technique |
|---|---|---|
| fields have a visible label, not just a placeholder | 3.3.2 | DOM: `labels` / `aria-labelledby` |
| personal-data fields declare autocomplete | 1.3.5 | DOM: input type and name |
| fields marked * are required for assistive tech too | 3.3.2 | label text vs `required` / `aria-required` |
| alt texts describe, decorative images are hidden | 1.1.1 | alt text patterns (file names, "decorative") |
| everything clickable is keyboard-focusable | 2.1.1 | computed `cursor: pointer` without a focusable ancestor |
| heading levels are not skipped | 1.3.1 | heading sequence |
| link texts say where they go | 2.4.4 | generic texts in 4 languages ("click here", "hier", …) |
| links opening a new tab say so | 3.2.5 | `target=_blank` without a hint |
| auto-updating content can be paused | 2.2.2 | `MutationObserver` for 7 s: still changing after 5 s and no pause button |
| animations stop when reduced motion is preferred | 2.3.3 | `reducedMotion: 'reduce'` + `document.getAnimations()` |
| no horizontal scrolling at 320px width | 1.4.10 | 320 px viewport, scroll width vs viewport |

What these tests taught along the way:
- **axe-core 4.10 no longer reports duplicate ids**, because WCAG 2.2 removed 4.1.1 Parsing.
- **Safari (WebKit) skips links on Tab.** Keyboard walks use Option(Alt)+Tab in WebKit.
- **Grid items default to `min-width: auto`,** so a reflow check must compare against the viewport, not the parent.
- **WCAG 2.2.2 only applies after 5 seconds.** A 3-second countdown is fine, a carousel is not.
- Widening the scan from WCAG 2.0 to 2.1/2.2 found a **real "Label in Name" bug** (WCAG 2.5.3) in the
  header: the mini-cart showed "Warenkorb 0" but was named "Warenkorb öffnen (0 Artikel)".

## Localization tests (`specs/cross-cutting/i18n`)

| Spec | Catches | How |
|---|---|---|
| `translations` | raw keys (`shop.title`), unfilled `{placeholders}` | page text scan |
| `pseudo-localization` | **hardcoded text** that bypasses the dictionary, including attributes and messages shown after actions | `?pseudo=1`: anything without `[!! … !!]` is hardcoded |
| `untranslated-text` | **English left in** German, French or Italian pages | same page in `uk/en` and in the target language; identical strings minus an allowlist |
| `regional-spelling` | **Swiss "ss" in DE/AT, "ß" in CH** (UI and product texts, even a `window.prompt` message) | spelling rules per market |
| `locale-formats` | currency position, decimal and grouping separators, date order | written rules per locale, including CLDR's Italian 5-digit grouping |
| `text-overflow` | long translations overflowing buttons, tabs, chips, also with 30 % longer pseudo text | `scrollWidth > clientWidth` |
| `terminology` | one concept, one word ("Warenkorb" everywhere, never "Einkaufswagen") | glossary per language |

`src/utils/i18n.ts` collects all user-facing text: visible text, `<option>`s, `placeholder`,
`aria-label`, `title` and `alt`. It skips content marked `translate="no"`, catalog content
(`data-i18n="content"`) and other-language sections (`lang="en"`). Rules and allowlists are in
`src/data/localization.ts`.

**Bugs these tests found in the app (fixed in 1.3.0):**
- Hardcoded English labels ("Main", "Select all", "market · language")
- Market names in English inside German sentences ("Ungültige Postleitzahl für Switzerland")
- Swiss spelling shown in Germany and Austria ("Grösse", "Strasse", "heiss")
- Names misused as `aria-label`

One assumption in the test data was wrong: Italian doesn't group 4-digit numbers (CLDR).

## Known issues: real bugs, a green pipeline, and a bug report

The app has **real bugs** (functional and accessibility). The tests don't know about them: they
check correct behaviour and fail. Which failures are already known is recorded separately, in
`src/data/known-issues.ts`, like links to bug tickets:

```ts
{
  id: 'QA-1',
  description: 'Austria: the cart charges 19% VAT instead of 20%',
  tests: ['CART-01'],           // test ids
  projects: ['at-de'],          // only where the bug shows: the same test must pass in other markets
},
```

`platforms: ['linux']` limits an entry to an operating system, for bugs that only show with Linux fonts
in CI (QA-18: the registration form is 66px too wide at 320px on Linux, fine on macOS).

An automatic fixture (`knownIssue` in `src/fixtures/test.ts`) matches each test against the registry:

| Run | What happens to a known bug's test | Result |
|---|---|---|
| Main CI (`npx playwright test`) | runs, fails, is reported as an **expected failure** (`test.fail`) with a `known issue` annotation | green |
| Bug report (`npm run test:known-issues`, `known-issues.yml` weekly) | markers off, the test **fails for real** | red, by design |
| After the bug is fixed | "expected to fail, but passed" | red → delete the entry |

The weekly `known-issues.yml` run ends with a **summary by bug id** (`scripts/known-issues-summary.mjs`,
in the job summary): which known bugs still fail and where, which known bugs pass again ("fixed?
remove them"), and every failure that is **not** a known bug. The job is green while only known bugs
fail, and red on a new failure or when the run did not complete, so "red" always means something new.


So the pipeline stays green, the evidence stays in the report, and a new bug (not in the registry)
still turns the build red. Current registry: 10 functional bugs (VAT, payment methods, free-shipping
boundary, order numbers, postcodes, a missing translation, Italian dates, logout empties the cart,
the confirmation without an order number, the Swiss header breaking into two rows at 1024px) and 8
accessibility issues.

**Free-shipping boundary.** No discovery-based test hit the threshold *exactly*, so `>` vs `>=` was
invisible. A boundary test mocks one product priced at half the threshold. Boundary values need
controlled data; discovery alone can't reach them.

**Visual tolerance.** Playwright's default per-pixel colour tolerance (`threshold: 0.2`) treats
indigo and teal as equal when their brightness is similar, so a brand-colour change went unnoticed.
Lowered to `0.1`. That in turn revealed a **stale baseline** the lenient tolerance had hidden, so
`test:visual:update` now uses `--update-snapshots=all`.

## No hardcoded test data for the catalog

The tests don't know which products exist. Each test **discovers** them on the live shop first,
then acts on what it found, so a catalog change never causes a false failure:

```ts
const soldOut = await shopPage.outOfStockProductIds();          // read the live page
test.skip(soldOut.length === 0, 'Nothing is sold out right now');
for (const id of soldOut) await expect(shopPage.card(id).addButton).toBeDisabled();
```

- `productIds()`, `inStockProductIds()`, `outOfStockProductIds()`, `directlyAddableProductIds()`,
  `productIdsWithOptions()`, `saleProductIds()`: candidates are collected **before** acting, so a
  sold-out product is never picked for a purchase.
- Expected values come from the page itself (a card's price, a sale badge's percentage) plus the
  market's **business rules** in `src/data/markets.ts` (VAT, shipping, rounding, postal formats).
- When a scenario needs data the site doesn't currently have (e.g. nothing is on sale), the test is
  **skipped with a reason** in the report instead of failing.

## Code style: ESLint and Prettier

| Command | What it does |
|---|---|
| `npm run lint` / `npm run lint:fix` | ESLint (`eslint.config.mjs`), zero warnings allowed |
| `npm run format` / `npm run format:check` | Prettier (`.prettierrc`: 120 columns, single quotes, trailing commas) |
| `npm run typecheck` | TypeScript |
| `npm run lint:test-ids` | every test has a unique id |

All four run in CI before any test. The rules:
- **typescript-eslint** `strict` + `stylistic`, plus `no-floating-promises`: an un-awaited
  `click()` or `expect()` is the most common Playwright bug, and the compiler doesn't catch it.
- **eslint-plugin-playwright** recommended: web-first assertions (`await expect(locator).toHaveText()`
  instead of reading text and comparing), no `waitForTimeout`, no `force: true` without a reason,
  every test inside a `test.describe`.
- **Specs import `test` and `expect` from `@fixtures`**, never from `@playwright/test`: the base
  `test()` has no market options, page objects or known-issue markers.
- **Imports sorted** in groups: Node built-ins, packages, `@aliases`, relative.
- **Blank lines** before `return`, around `if` blocks and after `const` groups.

Exceptions are explained next to them: in `eslint.config.mjs` for a whole rule, or with
`// eslint-disable-next-line <rule> -- <reason>` for a single line.

## Page and component object conventions

- **No getters.** Elements are `readonly` fields. Methods are only for elements that need a
  parameter, or for actions.
- **Constructors only in base classes.** `BasePage` receives `page` and the market context;
  `BaseComponent` receives its **root locator**. Subclasses don't declare a constructor.
- **Components are scoped to their root.** Their fields are built from `this.root`, so a test id
  can't accidentally match an element in another part of the page.

```ts
export class LoginPage extends BasePage {
  protected readonly path = 'login';
  readonly username = this.page.getByTestId('login-username');   // fixed element → field
  readonly submit = this.page.getByTestId('login-submit');

  async login(user: string, password: string) { … }              // action → method
}

export class Header extends BaseComponent {                       // new Header(page.getByTestId('header'))
  readonly cartCount = this.root.getByTestId('cart-count');       // scoped to the header
  navLink(name: NavItem) { return this.root.getByTestId(`nav-${name}`); }  // parameter → method
}
```

Fields are safe because Playwright locators are lazy: they're re-resolved on every action and
assertion, so they never go stale.

### Steps in the report

Actions show up in the HTML report and trace as **named steps**, with the clicks and assertions
nested under them. Two levels:

1. **`@step` decorator** (`src/utils/step.ts`) on page-object, component and flow actions. Every test
   that calls them gets the steps for free:

   ```ts
   @step((productId: string, times = 1) => `Add ${productId} to the cart ×${times}`)
   async addToCart(productId: string, times = 1) { … }
   ```

   Decorated: navigation (`Open /ch/de/shop`), logins (`Log in as standard_user`, never the
   password), form fills, add-to-cart, checkout, market and language switches, and the discovery
   queries (`Find in-stock products`). Not decorated: locator helpers and per-element reads that run
   in loops, which would flood the report.

2. **`test.step` phases** in the tests: each phase (an action plus the checks that prove it)
   is one step, named after the expected outcome. Values a later phase needs are returned from
   the step:

   ```ts
   await test.step('increasing the quantity: count 2, subtotal doubles', async () => {
     await line.stepper.increaseButton.click();
     await expect(miniCart.count).toHaveText('2');
     await expect(miniCart.subtotal).toHaveAttribute('data-amount', String(round2(price * 2)));
   });

   const total = await test.step('add it and view the cart', async () => {
     await shopPage.addToCart(id);
     await cartPage.open();

     return cartPage.amount('total');
   });
   ```

   A journey (`specs/e2e`) reads as a story:

   ```
   ✓ logging out during checkout returns to login; logging in again resumes with the cart
     ✓ reach checkout as the standard user
         Start checkout from the cart
         Log in as standard when asked › Log in as standard_user
     ✓ log out: back to login, the cart is kept
         Log out
     ✓ log in as another user and buy
         Place the order › Place the order, pay with invoice › Fill in the address (Zürich)
   ```

Rules: a step per phase, not per line. A test that is a single phase gets no extra step (it would
repeat the test title). Loops over discovered data get a step per item, named after the item
(`p-jacket: the card opens a page with the same name and price`). Generic page scans (axe, WCAG
checks, screenshots) are one phase each.

## Projects

| Project | Browser | Market / lang | Runs |
|---|---|---|---|
| `ch-de` | Chromium | ch / de | everything |
| `ch-fr`, `ch-it`, `de-de`, `at-de`, `uk-en` | Chromium | as named | `@market` tests only |
| `firefox`, `webkit` | Firefox, WebKit | ch / de | everything |
| `mobile` | Pixel 7 emulation | ch / fr | `@smoke` only |

A test tagged `@market` behaves differently per tenant and reads its expectations from `ctx`:

```ts
test('offers only the payment methods of the market', { tag: '@market' }, async ({ checkoutPage, ctx }) => {
  // ...
  expect(await checkoutPage.paymentMethods()).toEqual(ctx.data.payments);
});
```

## Visual regression tests

```bash
npm run test:visual            # compare against the committed baselines
npm run test:visual:update     # accept changes: re-render all baselines
```

- Both commands start the pinned app image and the `mcr.microsoft.com/playwright:v<version>-noble`
  test container on a private Docker network.
  Fonts render differently on macOS, Windows and Linux, so baselines are only ever produced on
  Linux. The CI `visual` job uses the same image.
- Visual projects exist only when `VISUAL=1` is set, so a normal `npx playwright test` on
  your Mac never compares screenshots.
- What keeps screenshots stable:
  - a fixed clock (`page.clock.setFixedTime`)
  - animations and the caret disabled
  - waiting for fonts, skeletons and toasts to settle
  - masking content that changes by design (the live price, order numbers)
  - a screenshot-only stylesheet (`src/utils/screenshot.css`) that un-sticks the header
- Baselines live in `specs/visual/__screenshots__/<project>/`. Review changed PNGs in the pull
  request like any other code change.
- `@playwright/test` is pinned to an exact version because the Docker image tag must match it.
  When you upgrade, also update the image tag in `.github/workflows/ci.yml` and re-run
  `test:visual:update`.

## Fixture options

| Option | Default | Purpose |
|---|---|---|
| `market` / `lang` | `ch` / `de` | Tenant used by page objects and test data |
| `acceptCookies` | `true` | Seeds consent in `localStorage` so the banner does not cover the page |
| `loggedInAs` | `null` | Injects a session (`'standard'`, `'admin'`) and skips the UI login |

```ts
test.use({ loggedInAs: 'standard', market: 'uk', lang: 'en' });
```
