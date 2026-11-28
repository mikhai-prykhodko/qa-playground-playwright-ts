/**
 * Config for `playwright merge-reports` in CI. The functional shards run on the runner
 * (/home/runner/work/…) and the visual job inside the Playwright container (/__w/…), so their
 * blob reports record different test folders. Pointing testDir at the real location lets
 * Playwright merge them into one HTML report.
 */
export default {
  testDir: 'specs',
};
