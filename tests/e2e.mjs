// End-to-end checks against a built site.
//   npm run build && npx astro preview --port 4323 &   then   npm run e2e
// Point it at another copy with B=https://kanywst.github.io/paypals-of-japan
import { chromium } from 'playwright';

const B = process.env.B ?? 'http://localhost:4323/paypals-of-japan';
const ok = (c, m) => {
  console.log(`${c ? '✓' : '✗'} ${m}`);
  if (!c) process.exitCode = 1;
};
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()}: ${m.text()}`));
page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`));

// home: family list and sorting
await page.goto(`${B}/`);
ok((await page.getAttribute('html', 'lang')) === 'en', 'home is English by default');
const n = await page.locator('#families > li').count();
ok(n >= 1, `family list has ${n} rows`);
const nums = async (col) => page.$$eval('#families > li', (rs, c) => rs.map((r) => Number(r.dataset[c])), col);
const founders = await nums('founders');
ok(founders.every((v, i) => i === 0 || founders[i - 1] >= v), 'families sorted by founders');
await page.click('[data-sort="listed"]');
const listed = await nums('listed');
ok(listed.every((v, i) => i === 0 || listed[i - 1] >= v), 'toggle sorts by listed');
ok((await page.getAttribute('[data-sort="listed"]', 'aria-pressed')) === 'true', 'toggle state exposed');
await page.click('[data-sort="founded"]');
const since = await nums('founded');
ok(since.every((v, i) => i === 0 || since[i - 1] <= v), 'toggle sorts by founding year');

// hero search lands on the people page with the query applied
await page.fill('#hero-q', 'zzzz-nobody');
await page.press('#hero-q', 'Enter');
await page.waitForURL(/\/roster\/\?q=/);
ok(await page.locator('#empty').isVisible(), 'hero search filters the people page');

// family page: orbit and list views, language switch keeps the page
await page.goto(`${B}/`);
const fam = await page.locator('#families .fam-id').first().getAttribute('href');
await page.goto(`${B.replace(/\/paypals-of-japan$/, '')}${fam}`);
ok((await page.locator('svg.orbit .node').count()) >= 1, `family orbit has nodes (${fam})`);
await page.click('#tab-list');
ok((await page.locator('#p-list').isVisible()) && !(await page.locator('#p-orbit').isVisible()), 'list tab swaps the panel');
ok((await page.locator('.people tbody tr').count()) >= 1, 'list has founders');
await page.locator('#tab-list').focus();
await page.keyboard.press('Home');
ok((await page.getAttribute('#tab-orbit', 'aria-selected')) === 'true', 'tab Home key selects the first view');
await page.keyboard.press('End');
ok((await page.getAttribute('#tab-list', 'aria-selected')) === 'true', 'tab End key selects the last view');
await page.click('.lang');
ok(page.url().includes('/ja/families/'), 'language switch keeps the family page');
ok((await page.getAttribute('html', 'lang')) === 'ja', 'Japanese page has lang=ja');

// person page: companies and sources with quotes
await page.click('#tab-list');
await page.locator('.people tbody th a').first().click();
ok(/\/ja\/people\//.test(page.url()), 'list opens the person page');
ok((await page.locator('.srcs li').count()) >= 1, 'person page lists sources');
ok((await page.locator('.srcs blockquote').count()) >= 1, 'a source is quoted');
ok((await page.locator('.card .pill').count()) >= 1, 'outcome pill shown');

// people filter: text, facets, clear
await page.goto(`${B}/roster/`);
const total = await page.locator('.roster tbody tr').count();
await page.fill('#q', 'zzzz-nobody');
ok((await page.locator('#empty').isVisible()) && (await page.locator('.roster tbody tr:not([hidden])').count()) === 0, 'people: no match message');
ok(new URL(page.url()).searchParams.get('q') === 'zzzz-nobody', 'people: text filter is reflected in the URL');
await page.fill('#q', '');
ok((await page.locator('.roster tbody tr:not([hidden])').count()) === total, 'people: clearing shows all');
await page.click('.chip[data-out="listed"]');
const shown = await page.locator('.roster tbody tr:not([hidden])').count();
const allListed = await page.$$eval('.roster tbody tr:not([hidden])', (rs) => rs.every((r) => r.dataset.out.split(' ').includes('listed')));
ok(shown > 0 && shown < total && allListed, `people: outcome facet (${shown})`);
const sharedFilters = page.url();
ok(new URL(sharedFilters).searchParams.getAll('outcome').includes('listed'), 'people: outcome filter is shareable');
await page.goto(sharedFilters);
ok((await page.getAttribute('.chip[data-out="listed"]', 'aria-pressed')) === 'true', 'people: shared URL restores selected facets');
ok((await page.locator('.roster tbody tr:not([hidden])').count()) === shown, 'people: shared URL restores filtered rows');
await page.click('#clear');
ok((await page.locator('.roster tbody tr:not([hidden])').count()) === total, 'people: clear filters');

// timeline and lineage render
await page.goto(`${B}/timeline/`);
ok((await page.locator('svg.lanes .chip-link').count()) >= 1, 'timeline has companies');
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
for (const p of ['/', '/ja/', '/roster/', '/timeline/', '/lineage/', fam.replace(/^\/paypals-of-japan/, '')]) {
  await phone.goto(`${B}${p}`);
  const over = await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(over <= 1, `phone ${p}: no page-level horizontal overflow (${over}px)`);
}

ok(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
await browser.close();
