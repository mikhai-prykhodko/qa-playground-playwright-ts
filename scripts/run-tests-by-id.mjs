#!/usr/bin/env node
// Runs tests by id:  npm run t -- CART-03            one test (in every project it belongs to)
//                    npm run t -- A11Y-01            all variants (@A11Y-01-cart, @A11Y-01-help, …)
//                    npm run t -- CART-03 CHK-01 --project=ch-de --headed
// Arguments that look like an id (with or without "@") are ids; everything else goes to Playwright.
import { spawnSync } from 'node:child_process';

const isId = (a) => /^@?[A-Za-z0-9]+-\d{2}(-[a-z0-9-]+)?$/.test(a);
const args = process.argv.slice(2);
const ids = args.filter(isId).map((a) =>
  a
    .replace(/^@/, '')
    .toUpperCase()
    .replace(/^([A-Z0-9]+-\d{2})(.*)$/, (_, b, v) => b + v.toLowerCase()),
);
if (!ids.length) {
  console.error('Usage: npm run t -- <ID> [<ID> …] [playwright options]   e.g. npm run t -- CART-03');
  process.exit(2);
}
// The id is followed by a space or the end of the title+tags string; "-variant" is optional.
const grep = `@(${ids.join('|')})(-[a-z0-9-]+)?(\\s|$)`;
const { status } = spawnSync('npx', ['playwright', 'test', '--grep', grep, ...args.filter((a) => !isId(a))], {
  stdio: 'inherit',
});
process.exit(status ?? 1);
