import tsParser from '@typescript-eslint/parser';
import playwright from 'eslint-plugin-playwright';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import tseslint from 'typescript-eslint';

const ALIASES = 'fixtures|pages|components|data|utils|flows';

export default [
  {
    ignores: [
      '**/node_modules/*',
      '**/test-results/*',
      '**/playwright-report/*',
      '**/blob-report/*',
      'qa-playground/**',
    ],
  },
  ...tseslint.configs.strict,
  ...tseslint.configs.stylistic,
  // Playwright rules — specs and the framework code
  {
    ...playwright.configs['flat/recommended'],
    files: ['specs/**/*.ts', 'src/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Discovery-based tests skip with a reason when the live data has no candidate.
      'playwright/no-skipped-test': 'off',
      // Market rules legitimately branch (e.g. "only markets with several languages").
      'playwright/no-conditional-in-test': 'off',
      'playwright/no-conditional-expect': 'off',
      'playwright/require-top-level-describe': 'error',
      // Test-id tags are template literals in generated tests (`@A11Y-01-${idSuffix(path)}`); the rule
      // only accepts literals. Ids are validated by `npm run lint:test-ids` instead.
      'playwright/valid-test-tags': 'off',
      // Page objects are named *Page, so the rule mistakes formsPage.fill() for page.fill().
      'playwright/prefer-locator': 'off',
      // Assertions also live in page objects and helpers (expect* methods, toHaveScreenshot wrappers).
      'playwright/expect-expect': 'off',
    },
  },
  // TypeScript rules — all .ts files
  {
    files: ['**/*.ts'],
    plugins: {
      'simple-import-sort': simpleImportSort,
    },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Import sorting: external → internal, alphabetical within groups
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            // Node builtins
            ['^node:'],
            // External packages (not our @aliases)
            [`^(?!@(${ALIASES})(/|$))@?\\w`],
            // Internal @aliases
            [`^@(${ALIASES})(/|$)`],
            // Relative parent imports
            ['^\\.\\.'],
            // Relative sibling/index imports
            ['^\\./'],
          ],
        },
      ],
      'simple-import-sort/exports': 'error',
      '@typescript-eslint/consistent-type-definitions': 'off',
      // Catch unawaited Playwright calls (page.click(), expect(), etc.)
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      // Blank line before return statements (except single-line functions)
      'newline-before-return': 'error',
      // Blank line between class members — but fields declared on one line may sit together
      'lines-between-class-members': ['error', 'always', { exceptAfterSingleLine: true }],
      // Blank lines around `if` blocks and after `const` runs
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'if' },
        { blankLine: 'always', prev: 'if', next: '*' },
        { blankLine: 'always', prev: 'const', next: '*' },
        { blankLine: 'any', prev: 'const', next: 'const' },
      ],
    },
  },
  // Specs use the project's test() — it carries the market options, page objects, flows and
  // the known-issues fixture. Importing it from @playwright/test silently loses all of that.
  {
    files: ['specs/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['test', 'expect'],
              message: "Import test and expect from '@fixtures' (market options, page objects, known issues).",
            },
          ],
        },
      ],
    },
  },
  // Prettier last — overrides all formatting rules
  eslintPluginPrettierRecommended,
];
