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

## Choosing the app under test

| How | Command | When |
|---|---|---|
| Pinned image (default) | `npx playwright test` | Normal runs, CI |
| Another image | `APP_IMAGE=ghcr.io/mikhai-prykhodko/qa-playground:edge npx playwright test` | Try unreleased app changes (`edge`), or a local build (`qa-playground:local`) |
| Local source | `APP_MODE=source npx playwright test` | Change the app and the tests together. Builds `../qa-playground` (override with `APP_DIR`). |
| Running instance | `BASE_URL=https://mikhai-prykhodko.github.io/qa-playground/ npx playwright test` | Smoke-test a deployment |

Before the tests start, the run prints which build it's testing, read from the app's `/version.json`.

**Upgrading the app version:** change `appUnderTest.version` in a pull request. CI then runs the
whole suite against the new image before it's merged, the same way you'd review a dependency bump.

## Structure

```
qa-playground-playwright-ts/
├── playwright.config.ts     # market × browser project matrix, web server, reporters
├── scripts/                 # visual-docker.sh: visual tests in the Playwright Linux image
├── src/
│   ├── fixtures/test.ts     # custom test(): market options, storage seeding, page objects
│   ├── pages/               # Page Objects (BasePage + one class per page)
│   ├── components/          # Component Objects shared by pages (Header, CookieBanner)
│   ├── data/                # Expected behaviour per market, i18n texts, users, addresses
│   └── utils/               # Money / VAT helpers, visual-test helpers
└── specs/
    ├── ui/                  # Page-level functional tests
    ├── e2e/                 # Shop → cart → login → checkout flows
    ├── network/             # page.route() mocking: stubs, errors, latency
    ├── i18n/                # Translation completeness, language switching
    ├── a11y/                # axe-core accessibility scans
    └── visual/              # Screenshot comparison + __screenshots__/ baselines
```

## Running

```bash
npx playwright test                          # everything
npx playwright test --project=uk-en          # one market
npx playwright test --grep @smoke            # by tag (@smoke, @market, @a11y)
npx playwright test specs/e2e --headed       # watch it run
npx playwright test --ui                     # interactive UI mode
BASE_URL=https://mikhai-prykhodko.github.io/qa-playground/ npx playwright test   # against the deployed app
```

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
