#!/usr/bin/env node
// Summary of a known-issues run (KNOWN_ISSUES=report): which registered bugs failed, what failed
// WITHOUT being a known bug, and which known bugs no longer fail.
//
//   node scripts/known-issues-summary.mjs known-issues-results.json
//
// Writes a Markdown table to the GitHub job summary ($GITHUB_STEP_SUMMARY; stdout locally) and
// annotations (warning = known bug, error = new failure, notice = known bug looks fixed).
// Exit code: 0 when every failure is a known bug, 1 on a new failure or when the run did not complete.
// So the weekly run is green while only known bugs fail, and red when something new breaks.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'known-issues-results.json';
const out = (text) =>
  process.env.GITHUB_STEP_SUMMARY ? appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`) : console.log(text);
const annotate = (level, title, message) => console.log(`::${level} title=${title}::${message.replace(/\r?\n/g, ' ')}`);

if (!existsSync(file)) {
  annotate(
    'error',
    'Known issues run did not complete',
    `${file} was not written — the suite crashed before reporting`,
  );
  process.exit(1);
}

const raw = readFileSync(file, 'utf8');
// tolerate log lines before the JSON (e.g. the "App under test" banner when stdout was captured)
const report = JSON.parse(raw.slice(Math.max(0, raw.search(/^\{/m))));
const errors = report.errors ?? [];
const known = new Map(); // "QA-1" → { description, failed: Map(test → Set(projects)) }
const fixed = new Map(); // "QA-1" → Set("test [project]")
const unknown = [];

const walk = (suite, path) => {
  for (const child of suite.suites ?? []) walk(child, [...path, child.title]);
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      const name = [...path, spec.title].filter(Boolean).join(' › ');
      const issue = (test.annotations ?? []).find((a) => a.type === 'known issue')?.description;
      const failed = test.status === 'unexpected';

      if (issue) {
        const [id, ...rest] = issue.split(': ');

        if (failed) {
          const entry = known.get(id) ?? { description: rest.join(': '), failed: new Map() };

          entry.failed.set(name, (entry.failed.get(name) ?? new Set()).add(test.projectName));
          known.set(id, entry);
        } else if (test.status === 'expected') {
          fixed.set(id, (fixed.get(id) ?? new Set()).add(`${name} [${test.projectName}]`));
        }
      } else if (failed) {
        const message = test.results.find((r) => r.error)?.error?.message ?? '';

        unknown.push({
          name,
          project: test.projectName,
          message: message.replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0],
        });
      }
    }
  }
};

for (const suite of report.suites ?? []) walk(suite, [suite.title]);

const byId = (a, b) => Number(a.slice(3)) - Number(b.slice(3));
const stats = report.stats ?? {};
const totalKnown = [...known.values()].reduce((n, e) => n + [...e.failed.values()].reduce((m, p) => m + p.size, 0), 0);
const completed = errors.length === 0 && (stats.expected ?? 0) + (stats.unexpected ?? 0) > 0;

out(`## Known issues run`);
out('');
out(
  `| | |\n|---|---|\n| Passed | ${stats.expected ?? 0} |\n| Failed: known bugs | ${totalKnown} |\n| **Failed: NOT a known bug** | **${unknown.length}** |\n| Known bugs that no longer fail | ${fixed.size} |`,
);
out('');

if (!completed) {
  out(
    `### ❌ The run did not complete\n\n${errors.map((e) => `- ${(e.message ?? '').replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0]}`).join('\n')}`,
  );
  annotate(
    'error',
    'Known issues run did not complete',
    errors.map((e) => e.message ?? '').join(' / ') || 'no tests ran',
  );
}

if (unknown.length) {
  out(
    `### ❌ Failures that are NOT a known bug\n\nNew bug or broken test: investigate, then fix it or register it in \`src/data/known-issues.ts\`.\n`,
  );
  out('| Test | Project | Error |\n|---|---|---|');
  for (const u of unknown) {
    out(`| ${u.name} | ${u.project} | ${u.message.slice(0, 160).replace(/\|/g, '\\|')} |`);
    annotate('error', `New failure: ${u.name}`, `[${u.project}] ${u.message}`);
  }

  out('');
}

if (known.size) {
  out('### Known bugs (still failing)\n\n| Bug | Description | Failing tests |\n|---|---|---|');
  for (const [id, entry] of [...known].sort(([a], [b]) => byId(a, b))) {
    const tests = [...entry.failed].map(([name, projects]) => `${name} (${[...projects].join(', ')})`);

    out(`| ${id} | ${entry.description.replace(/\|/g, '\\|')} | ${tests.join('<br>')} |`);
    annotate('warning', `${id} still open`, `${entry.description} — ${tests.length} failing test(s)`);
  }

  out('');
}

if (fixed.size) {
  out('### ✅ Known bugs that no longer fail — fixed? Remove them from the register\n');
  for (const [id, tests] of [...fixed].sort(([a], [b]) => byId(a, b))) {
    out(`- **${id}**: ${[...tests].join(', ')}`);
    annotate('notice', `${id} looks fixed`, `${[...tests].join(', ')} passed — remove ${id} from known-issues.ts`);
  }
}

process.exit(!completed || unknown.length ? 1 : 0);
