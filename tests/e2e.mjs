// End-to-end checks against a built site.
//   npm run build && npx astro preview --port 4323 &   then   npm run e2e
// Point it at another copy with B=https://kanywst.github.io/mafia-jp
import { chromium } from 'playwright';

const B = process.env.B ?? 'http://localhost:4323/mafia-jp';
const ok = (c, m) => {
  console.log(`${c ? '✓' : '✗'} ${m}`);
  if (!c) process.exitCode = 1;
};
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()}: ${m.text()}`));
page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`));

// home: ledger and sorting
await page.goto(`${B}/`);
ok((await page.getAttribute('html', 'lang')) === 'en', 'home is English by default');
const rows = page.locator('.ledger tbody tr');
const n = await rows.count();
ok(n >= 1, `ledger has ${n} rows`);
const nums = async (col) => page.$$eval('.ledger tbody tr', (rs, c) => rs.map((r) => Number(r.dataset[c])), col);
const founders = await nums('founders');
ok(founders.every((v, i) => i === 0 || founders[i - 1] >= v), 'ledger sorted by founders');
await page.click('.sorter button[data-sort="listed"]');
const listed = await nums('listed');
ok(listed.every((v, i) => i === 0 || listed[i - 1] >= v), 'toggle sorts by listed');
ok((await page.getAttribute('.sorter button[data-sort="listed"]', 'aria-pressed')) === 'true', 'toggle state exposed');
ok((await page.locator('.ledger tbody tr .rank').first().innerText()) === '1', 'ranks renumbered');

// language switch keeps the page
const fam = await page.locator('.ledger .fam').first().getAttribute('href');
await page.goto(`${B.replace(/\/mafia-jp$/, '')}${fam}`);
ok((await page.locator('.plate').count()) >= 1, `family chart has plates (${fam})`);
await page.click('.lang-tab');
ok(page.url().includes('/ja/families/'), 'language switch keeps the family page');
ok((await page.getAttribute('html', 'lang')) === 'ja', 'Japanese page has lang=ja');

// person page: card and exhibits with quotes
await page.locator('.plate-link').first().click();
ok(/\/ja\/people\//.test(page.url()), 'plate opens the person file');
ok((await page.locator('.exhibits li').count()) >= 1, 'person page lists exhibits');
ok((await page.locator('.exhibits blockquote').count()) >= 1, 'an exhibit quotes the source');
ok((await page.locator('.card .stamp').count()) >= 1, 'outcome stamp shown');

// roster filter
await page.goto(`${B}/roster/`);
const total = await page.locator('.roster tbody tr').count();
await page.fill('#q', 'zzzz-nobody');
ok((await page.locator('#empty').isVisible()) && (await page.locator('.roster tbody tr:not([hidden])').count()) === 0, 'roster: no match message');
await page.fill('#q', '');
ok((await page.locator('.roster tbody tr:not([hidden])').count()) === total, 'roster: clearing shows all');

// timeline and lineage render
await page.goto(`${B}/timeline/`);
ok((await page.locator('svg.lanes a').count()) >= 1, 'timeline has plates');
await page.goto(`${B}/lineage/`);
ok((await page.locator('svg.tree .node').count()) >= 2, 'lineage tree has nodes');

// every internal link resolves (crawl from the two home pages)
const seen = new Set();
const queue = [`${B}/`, `${B}/ja/`];
const origin = new URL(B).origin;
let broken = 0;
while (queue.length) {
  const url = queue.shift();
  if (seen.has(url)) continue;
  seen.add(url);
  const res = await page.request.get(url);
  if (!res.ok()) {
    broken++;
    console.log(`  broken: ${url} ${res.status()}`);
    continue;
  }
  if (!(res.headers()['content-type'] ?? '').includes('text/html')) continue;
  const html = await res.text();
  for (const m of html.matchAll(/(?:href|src)="([^"#?]+)/g)) {
    const u = new URL(m[1], url);
    if (u.origin === origin && u.pathname.startsWith(new URL(B).pathname)) queue.push(u.href);
  }
}
ok(broken === 0, `internal links: ${seen.size} checked, ${broken} broken`);

// phone: nothing but the scrolling charts may overflow
const phone = await browser.newPage({ viewport: { width: 375, height: 800 } });
for (const p of ['/', '/ja/', '/roster/', '/timeline/', '/lineage/', fam.replace(/^\/mafia-jp/, '')]) {
  await phone.goto(`${B}${p}`);
  const over = await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(over <= 1, `phone ${p}: no page-level horizontal overflow (${over}px)`);
}

ok(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
await browser.close();
