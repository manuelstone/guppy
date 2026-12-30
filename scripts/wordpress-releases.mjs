// Keeps site/wordpress-releases.json: the release date of every major WordPress version, the latest first.
// Run by the `Publish site` action, so it has to be quick: it only asks which version is the latest, and
// downloads the release archive just when that one is missing from the file.
// It never fails: if WordPress.org does not answer, the file stays as it is and the next run tries again.

import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../site/wordpress-releases.json', import.meta.url);
const TIMEOUT_MS = 5000;

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

// The first cells of a row: <th ...>7.1</th><td ...>August 19, 2026</td>, with or without a link in the version.
// Minor versions (7.1.1) do not match.
function parseArchive(html) {
  const dates = new Map();
  for (const [, version, date] of html.matchAll(/<th[^>]*>(?:<a[^>]*>)?(\d+\.\d+)(?:<\/a>)?<\/th>\s*<td[^>]*>([A-Z][a-z]+ \d{1,2}, \d{4})<\/td>/g)) {
    dates.set(version, new Date(`${date} UTC`).toISOString().slice(0, 10));
  }
  return [...dates].map(([version, date]) => ({ version, date })).sort((a, b) => b.date.localeCompare(a.date));
}

try {
  let known = [];
  try { known = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* first run */ }

  const { offers } = await (await get('https://api.wordpress.org/core/version-check/1.7/')).json();
  const latest = offers[0].version.split('.').slice(0, 2).join('.');
  if (known.some((r) => r.version === latest)) {
    console.log(`WordPress ${latest} is already in the list.`);
  } else {
    const releases = parseArchive(await (await get('https://wordpress.org/download/releases/')).text());
    if (!releases.some((r) => r.version === latest)) throw new Error(`WordPress ${latest} is not in the release archive`);
    writeFileSync(FILE, `[\n${releases.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n]\n`);
    console.log(`Added WordPress ${latest}.`);
  }
} catch (err) {
  console.log(`WordPress releases not updated: ${err.message}`);
}
