import type { FullConfig } from '@playwright/test';

/**
 * Runs once before all tests (after the web server is up):
 * prints which build of the app is under test, so every report is traceable.
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;

  if (!baseURL) return;

  try {
    const res = await fetch(new URL('version.json', baseURL));

    if (res.ok) {
      const { version, commit } = (await res.json()) as { version: string; commit: string };

      process.env.APP_UNDER_TEST_VERSION = version;
      console.log(`\n🧪 App under test: ${baseURL} · version ${version} · commit ${commit.slice(0, 7)}\n`);

      return;
    }
  } catch {
    // fall through
  }
  console.log(`\n🧪 App under test: ${baseURL} · version unknown (no /version.json)\n`);
}
