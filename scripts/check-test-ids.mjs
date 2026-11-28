#!/usr/bin/env node
// Every test must carry exactly one id tag (@AREA-NN or @AREA-NN-variant), and no two tests may
// share an id. The same test running in several projects (markets, browsers) is ONE test.
// Lists the tests without running them; includes the visual suite (VISUAL=1).
// Also checks that every test id referenced in src/data/known-issues.ts exists.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ID = /^@[A-Z0-9]+-\d{2}(-[a-z0-9-]+)?$/;

function list(env) {
  const out = execFileSync('npx', ['playwright', 'test', '--list', '--reporter=json'], {
    env: { ...process.env, BASE_URL: 'http://localhost:0', ...env },
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(out.slice(out.indexOf('{')));
}

const owner = new Map(); // id → "file › describe › title"
const problems = [];

function walk(suite, path) {
  for (const child of suite.suites ?? []) walk(child, [...path, child.title]);
  for (const spec of suite.specs ?? []) {
    const name = [...path, spec.title].join(' › ');
    const ids = spec.tags.map((t) => `@${t}`.replace(/^@@/, '@')).filter((t) => ID.test(t));
    if (ids.length !== 1) {
      problems.push(`${ids.length ? 'several ids' : 'no id'}: ${name} ${ids.join(' ')}`);
      continue;
    }
    const known = owner.get(ids[0]);
    if (known && known !== name) problems.push(`${ids[0]} is used twice:\n    ${known}\n    ${name}`);
    owner.set(ids[0], name);
  }
}

for (const env of [{}, { VISUAL: '1' }]) for (const s of list(env).suites) walk(s, [s.title]);

// Known issues must point at real tests, or their expected-failure marker silently does nothing.
const registry = readFileSync(new URL('../src/data/known-issues.ts', import.meta.url), 'utf8');
for (const [, list] of registry.matchAll(/tests:\s*\[([^\]]*)\]/g)) {
  for (const [, id] of list.matchAll(/'([^']+)'/g)) {
    if (!owner.has(`@${id}`)) problems.push(`known-issues.ts references ${id}, but no test has that id`);
  }
}

if (problems.length) {
  console.error(`✘ Test id problems:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ ${owner.size} tests, every one with a unique id`);
