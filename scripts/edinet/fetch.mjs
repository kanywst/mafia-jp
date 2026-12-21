// Reads the latest annual securities report (有価証券報告書) of every listed company
// from EDINET, the FSA's disclosure system, and writes every officer whose
// career history says they founded the company, with the employers they joined
// before that, to data/edinet/founders.json.
//
//   EDINET_API_KEY=... node scripts/edinet/fetch.mjs [--days 400] [--limit N]
//
// The key is free: register an email at https://api.edinet-fsa.go.jp/api/auth/index.aspx?mode=1
// Downloads are cached in .cache/edinet/, so a re-run only fetches what is new.
// EDINET data is published under the Public Data License 1.0 (compatible with CC BY 4.0).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { foundersIn } from './officers.mjs';

const KEY = process.env.EDINET_API_KEY;
if (!KEY) {
  console.error('EDINET_API_KEY is not set. Register for a free key at https://api.edinet-fsa.go.jp/api/auth/index.aspx?mode=1');
  process.exit(2);
}
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return dflt;
  const value = Number(process.argv[i + 1]);
  if (!Number.isSafeInteger(value) || value < 1) throw new Error('Invalid --' + name);
  return value;
};
const DAYS = arg('days', 400);
const LIMIT = arg('limit', Infinity);
const root = new URL('../..', import.meta.url).pathname;
const cache = join(root, '.cache/edinet');
mkdirSync(join(cache, 'lists'), { recursive: true });
mkdirSync(join(cache, 'docs'), { recursive: true });
const API = 'https://api.edinet-fsa.go.jp/api/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, {signal:AbortSignal.timeout(30000)});
    if (res.ok) {
      const j = await res.json();
      if (j.metadata?.status && j.metadata.status !== '200') throw new Error(`${j.metadata.status} ${j.metadata.message}`);
      return j;
    }
    await sleep(2000 * (i + 1));
  }
  throw new Error('EDINET document list request failed');
}

// 1. document lists, newest first; keep the latest annual report per company
const latest = new Map();
const today = new Date(Date.now() + 9 * 3600000); // JST filing dates
for (let d = 0; d < DAYS; d++) {
  const date = new Date(today.getTime() - d * 86400000).toISOString().slice(0, 10);
  const file = join(cache, 'lists', `${date}.json`);
  let list;
  if (existsSync(file) && d > 2) list = JSON.parse(readFileSync(file, 'utf8'));
  else {
    list = (await getJson(`${API}/documents.json?date=${date}&type=2&Subscription-Key=${KEY}`)).results ?? [];
    writeFileSync(file, JSON.stringify(list));
    await sleep(300);
  }
  for (const r of list) {
    if (r.docTypeCode !== '120' || !r.secCode || r.xbrlFlag !== '1' || r.withdrawalStatus !== '0') continue;
    if (!r.edinetCode) continue;
    const previous = latest.get(r.edinetCode);
    if (!previous || r.submitDateTime > previous.submitDateTime) latest.set(r.edinetCode, r);
  }
  if (d % 30 === 0) console.log(`${date}: ${latest.size} companies so far`);
}

// 2. each report's officer block
const out = [];
let failures = 0;
let n = 0;
for (const r of latest.values()) {
  if (n++ >= LIMIT) break;
  const zip = join(cache, 'docs', `${r.docID}.zip`);
  if (!existsSync(zip)) {
    const res = await fetch(`${API}/documents/${r.docID}?type=1&Subscription-Key=${KEY}`, {signal:AbortSignal.timeout(60000)});
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('zip')) {
      failures++;
      console.log(`  skip ${r.docID} ${r.filerName}: ${res.status}`);
      continue;
    }
    writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
    await sleep(300);
  }
  let xbrl = '';
  try {
    xbrl = execFileSync('unzip', ['-p', zip, 'XBRL/PublicDoc/*.xbrl'], { maxBuffer: 256 * 1024 * 1024 }).toString('utf8');
  } catch {
    failures++;
    console.warn('Cannot extract',r.docID);
    continue;
  }
  const m = xbrl.match(/<jpcrp_cor:InformationAboutOfficersTextBlock[^>]*>([\s\S]*?)<\/jpcrp_cor:InformationAboutOfficersTextBlock>/);
  if (!m) continue;
  const html = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  for (const f of foundersIn(html)) {
    out.push({
      edinetCode: r.edinetCode,
      secCode: r.secCode.slice(0, 4),
      filer: r.filerName,
      docID: r.docID,
      period: r.periodEnd,
      source: `https://disclosure2.edinet-fsa.go.jp/WZEK0040.aspx?${r.docID}`,
      ...f,
    });
  }
  if (n % 100 === 0) console.log(`${n}/${latest.size} reports read, ${out.length} founders`);
}

mkdirSync(join(root, 'data/edinet'), { recursive: true });
out.sort((a, b) => a.secCode.localeCompare(b.secCode));
if (failures) throw new Error(failures + ' incomplete downloads or extractions; previous results retained');
const output = LIMIT === Infinity && DAYS === 400 ? 'founders.json' : 'candidates.json';
writeFileSync(join(root, 'data/edinet',output), JSON.stringify(out, null, 1) + '\n');
console.log(`${latest.size} companies, ${out.length} founders with a career line, written to data/edinet/${output}`);
