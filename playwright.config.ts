import fs from 'node:fs';
import path from 'node:path';

import { defineConfig, devices, type Project } from '@playwright/test';

import type { MarketOptions } from './src/fixtures/test';

// Local settings from .env (see .env.example). Variables already set in the shell win,
// so one-off overrides like `BASE_URL=… npx playwright test` keep working. CI sets them directly.
const ENV_FILE = path.join(__dirname, '.env');

if (fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

/** Reads an env var; empty values (e.g. `BASE_URL=`) count as "not set". */
const env = (name: string): string | undefined => process.env[name]?.trim() || undefined;

const CI = !!env('CI');
const PORT = Number(env('APP_PORT') ?? 4173);

/**
 * Where the app under test comes from:
 *   BASE_URL=…          → an already running or deployed instance; nothing is started
 *   APP_MODE=image      → (default) the pinned Docker image from package.json "appUnderTest"
 *   APP_MODE=source     → build and serve a local checkout of the app repository (APP_DIR)
 * APP_IMAGE overrides the image, e.g. APP_IMAGE=qa-playground:local or …:edge
 */
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
const APP_IMAGE: string = env('APP_IMAGE') ?? `${pkg.appUnderTest.image}:${pkg.appUnderTest.version}`;
const APP_MODE = env('APP_MODE') ?? 'image';
/** Used by APP_MODE=source: a sibling checkout of the app repository by default. */
const APP_DIR = path.resolve(__dirname, env('APP_DIR') ?? '../qa-playground');
const CONTAINER = 'qa-playground-under-test';

// Always ends with "/" — tests navigate with relative paths, so sub-path hosting works.
const BASE_URL = (env('BASE_URL') ?? `http://localhost:${PORT}`).replace(/\/?$/, '/');
/**
 * Visual tests compare against Linux baselines (fonts render differently per OS),
 * so they run only when VISUAL=1 — locally via Docker (npm run test:visual), or in CI.
 */
const VISUAL = !!env('VISUAL');

function appServer() {
  if (env('BASE_URL')) return undefined;

  if (APP_MODE === 'source') {
    return {
      command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
      cwd: APP_DIR,
      url: BASE_URL,
      reuseExistingServer: !CI,
      timeout: 120_000,
    };
  }

  return {
    // Remove a leftover container from an aborted run, then run the pinned image in the foreground;
    // Playwright stops it (and --rm deletes it) when the run ends.
    // `exec` makes docker replace the shell, so the stop signal reaches it (and the container).
    command: `docker rm -f ${CONTAINER} >/dev/null 2>&1; exec docker run --rm --name ${CONTAINER} -p ${PORT}:8080 ${APP_IMAGE}`,
    gracefulShutdown: { signal: 'SIGTERM' as const, timeout: 10_000 },
    url: `${BASE_URL}healthz`,
    reuseExistingServer: !CI,
    timeout: 180_000, // first run may pull the image
    stdout: 'ignore' as const,
    stderr: 'pipe' as const,
  };
}

/**
 * Market × language matrix. The full suite runs once on the reference
 * market (ch-de); other markets run only tests tagged @market — the ones
 * whose behaviour actually differs per market (prices, VAT, payments, i18n…).
 */
const MARKET_MATRIX: [MarketOptions['market'], MarketOptions['lang']][] = [
  ['ch', 'de'],
  ['ch', 'fr'],
  ['ch', 'it'],
  ['de', 'de'],
  ['at', 'de'],
  ['uk', 'en'],
];

const marketProjects: Project<MarketOptions>[] = MARKET_MATRIX.map(([market, lang]) => {
  const isReference = market === 'ch' && lang === 'de';

  return {
    name: `${market}-${lang}`,
    use: { ...devices['Desktop Chrome'], market, lang },
    testIgnore: '**/visual/**',
    ...(isReference ? {} : { grep: /@market/ }),
  };
});

export default defineConfig<MarketOptions>({
  testDir: './specs',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  workers: CI ? 2 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 5_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.002,
      // Per-pixel colour tolerance (YIQ). The default 0.2 let a brand-colour change from indigo
      // to teal pass unnoticed (similar luminance) — found by the bug hunt. Baselines render in
      // one Linux image, so the stricter value adds no noise.
      threshold: 0.1,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      stylePath: './src/utils/screenshot.css',
    },
  },
  // One baseline per project, no OS suffix: baselines are always produced on Linux.
  snapshotPathTemplate: '{testDir}/cross-cutting/visual/__screenshots__/{projectName}/{arg}{ext}',
  // On CI every shard writes a blob report; a later job merges them into one HTML report.
  reporter: CI ? [['list'], ['github'], ['blob']] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    testIdAttribute: 'data-testid',
    trace: CI ? 'on-first-retry' : 'on',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: VISUAL
    ? [
        {
          name: 'visual',
          testMatch: '**/visual/*.spec.ts',
          grepInvert: /@mobile/,
          use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
        },
        { name: 'visual-mobile', testMatch: '**/visual/*.spec.ts', grep: /@mobile/, use: { ...devices['Pixel 7'] } },
      ]
    : [
        ...marketProjects,
        // Cross-browser: full suite on the reference market.
        {
          name: 'firefox',
          testIgnore: '**/visual/**',
          use: { ...devices['Desktop Firefox'], market: 'ch', lang: 'de' },
        },
        { name: 'webkit', testIgnore: '**/visual/**', use: { ...devices['Desktop Safari'], market: 'ch', lang: 'de' } },
        // Mobile viewport: smoke tests only.
        {
          name: 'mobile',
          testIgnore: '**/visual/**',
          use: { ...devices['Pixel 7'], market: 'ch', lang: 'fr' },
          grep: /@smoke/,
        },
      ],
  globalSetup: './src/global-setup.ts',
  webServer: appServer(),
});
