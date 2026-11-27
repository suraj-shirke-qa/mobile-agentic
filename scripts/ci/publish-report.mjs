#!/usr/bin/env node
// Adds one test run's HTML report to the GitHub Pages site and rebuilds the history index.
//
//   <site>/index.html             list of all published runs (newest first)
//   <site>/latest/index.html      redirects to the newest report
//   <site>/reports/<id>/          the Mobilewright HTML report of one run + run-info.json
//
// Usage: node scripts/ci/publish-report.mjs   (configured through the environment variables below)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const env = (name, fallback) => process.env[name] ?? fallback;

const REPORT_DIR = env('REPORT_DIR', 'mobilewright-report');
const JUNIT_FILE = env('JUNIT_FILE', 'test-results/junit.xml');
const SITE_DIR = env('SITE_DIR', 'site');
const MAX_REPORTS = Number(env('MAX_REPORTS', '50'));
const SITE_TITLE = env('SITE_TITLE', 'QA Shop – Mobile Test Reports');

const run = {
  id: env('REPORT_ID', `local-${Date.now()}`),
  runNumber: env('RUN_NUMBER', ''),
  runAttempt: env('RUN_ATTEMPT', '1'),
  runUrl: env('RUN_URL', ''),
  status: env('TEST_STATUS', 'unknown'),
  testType: env('TEST_TYPE', ''),
  environment: env('TEST_ENV', ''),
  trigger: env('TRIGGER', ''),
  branch: env('BRANCH', ''),
  commit: env('COMMIT_SHA', '').slice(0, 7),
  actor: env('ACTOR', ''),
  createdAt: new Date().toISOString(),
  ...readJunitCounts(JUNIT_FILE),
};

if (!existsSync(join(REPORT_DIR, 'index.html'))) {
  console.error(`No HTML report found at ${REPORT_DIR}/index.html`);
  process.exit(1);
}

const reportsDir = join(SITE_DIR, 'reports');
const target = join(reportsDir, run.id);
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(REPORT_DIR, target, { recursive: true });
writeFileSync(join(target, 'run-info.json'), JSON.stringify(run, null, 2));

const runs = loadRuns(reportsDir);
for (const old of runs.slice(MAX_REPORTS)) {
  rmSync(join(reportsDir, old.id), { recursive: true, force: true });
}
const kept = runs.slice(0, MAX_REPORTS);

writeFileSync(join(SITE_DIR, 'index.html'), renderIndex(kept));
mkdirSync(join(SITE_DIR, 'latest'), { recursive: true });
writeFileSync(join(SITE_DIR, 'latest', 'index.html'), renderRedirect(`../reports/${encodeURIComponent(kept[0].id)}/`));
// Serve files as-is (no Jekyll processing).
writeFileSync(join(SITE_DIR, '.nojekyll'), '');

console.log(`Published report "${run.id}" (${kept.length} report(s) kept, max ${MAX_REPORTS}).`);

function readJunitCounts(file) {
  if (!existsSync(file)) return {};
  const root = readFileSync(file, 'utf-8').match(/<testsuites\b([^>]*)>/);
  if (!root) return {};
  const attr = (name) => Number(root[1].match(new RegExp(`\\b${name}="(\\d+)"`))?.[1] ?? 0);
  const total = attr('tests');
  const failed = attr('failures') + attr('errors');
  const skipped = attr('skipped');
  return { total, failed, skipped, passed: total - failed - skipped };
}

function loadRuns(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'run-info.json')))
    .map((entry) => JSON.parse(readFileSync(join(dir, entry.name, 'run-info.json'), 'utf-8')))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function statusBadge(status) {
  const label = { success: 'Passed', failure: 'Failed', cancelled: 'Cancelled' }[status] ?? status;
  return `<span class="badge ${escapeHtml(status)}">${escapeHtml(label)}</span>`;
}

function counts(r) {
  if (r.total === undefined) return '–';
  return `${r.passed}/${r.total} passed${r.failed ? `, <b>${r.failed} failed</b>` : ''}${r.skipped ? `, ${r.skipped} skipped` : ''}`;
}

function renderIndex(items) {
  const rows = items
    .map((r) => {
      const when = new Date(r.createdAt);
      const date = when.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
      const runLabel = r.runNumber ? `#${escapeHtml(r.runNumber)}${r.runAttempt !== '1' ? ` (attempt ${escapeHtml(r.runAttempt)})` : ''}` : escapeHtml(r.id);
      return `<tr>
        <td>${runLabel}</td>
        <td title="${escapeHtml(r.createdAt)}">${escapeHtml(date)} IST</td>
        <td>${statusBadge(r.status)}</td>
        <td>${counts(r)}</td>
        <td><code>@${escapeHtml(r.testType)}</code></td>
        <td>${escapeHtml(r.environment)}</td>
        <td>${escapeHtml(r.trigger)}</td>
        <td>${escapeHtml(r.branch)} <code>${escapeHtml(r.commit)}</code></td>
        <td class="links"><a href="reports/${encodeURIComponent(r.id)}/">Report</a>${r.runUrl ? ` · <a href="${escapeHtml(r.runUrl)}">Run</a>` : ''}</td>
      </tr>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(SITE_TITLE)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 2rem; color: #1f2328; }
  h1 { margin-bottom: .25rem; }
  .sub { color: #59636e; margin-top: 0; }
  .latest { display: inline-block; margin: 1rem 0 1.5rem; padding: .6rem 1rem; background: #4f46e5; color: #fff; border-radius: 6px; text-decoration: none; font-weight: 600; }
  table { border-collapse: collapse; width: 100%; font-size: .9rem; }
  th, td { text-align: left; padding: .55rem .7rem; border-bottom: 1px solid #d1d9e0; white-space: nowrap; }
  th { background: #f6f8fa; }
  tr:hover td { background: #f6f8fa; }
  .badge { padding: .15rem .55rem; border-radius: 999px; font-size: .8rem; font-weight: 600; }
  .badge.success { background: #dafbe1; color: #116329; }
  .badge.failure { background: #ffebe9; color: #a40e26; }
  .badge.cancelled, .badge.unknown, .badge.skipped { background: #eaeef2; color: #59636e; }
  .links a { color: #0969da; }
  code { font-size: .85em; }
</style>
</head>
<body>
<h1>${escapeHtml(SITE_TITLE)}</h1>
<p class="sub">Mobilewright end-to-end test reports from GitHub Actions. Newest first; the last ${MAX_REPORTS} runs are kept.</p>
<a class="latest" href="latest/">Open latest report →</a>
<table>
  <thead><tr><th>Run</th><th>Date</th><th>Result</th><th>Tests</th><th>Type</th><th>Env</th><th>Trigger</th><th>Branch / commit</th><th>Links</th></tr></thead>
  <tbody>
${rows}
  </tbody>
</table>
</body>
</html>
`;
}

function renderRedirect(url) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Latest test report</title>
<meta http-equiv="refresh" content="0; url=${escapeHtml(url)}"></head>
<body><a href="${escapeHtml(url)}">Open the latest test report</a></body></html>
`;
}
