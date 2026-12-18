// For companies whose site exposes no usable icon file, open the site in a real
// browser and screenshot the logo element in its header (often an inline SVG).
// Writes public/logos/<id>.png and records it in src/data/logos.json.
//   node scripts/capture-logos.mjs id=https://site id=https://site ...
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const root = new URL('..', import.meta.url).pathname;
const manifestPath = join(root, 'src/data/logos.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const jobs = process.argv.slice(2).map((a) => {
  const i = a.indexOf('=');
  return { id: a.slice(0, i), url: a.slice(i + 1) };
});

const SELECTORS = [
  'header h1 a img, header h1 img, header h1 svg',
  'header [class*="logo" i] img, header [class*="logo" i] svg, header img[class*="logo" i], header svg[class*="logo" i]',
  '[class*="header" i] [class*="logo" i] img, [class*="header" i] [class*="logo" i] svg',
  'header a[href="/"] img, header a[href="/"] svg, a[href="/"] img, a[href="/"] svg',
  'img[alt*="logo" i], img[src*="logo" i], [id*="logo" i] svg, [id*="logo" i] img',
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 3 });
for (const { id, url } of jobs) {
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => page.goto(url, { waitUntil: 'load', timeout: 30000 }));
    let el = null;
    for (const sel of SELECTORS) {
      for (const c of await page.locator(sel).all()) {
        const box = await c.boundingBox().catch(() => null);
        if (box && box.width >= 24 && box.height >= 12 && box.y < 300 && box.width < 600) {
          el = c;
          break;
        }
      }
      if (el) break;
    }
    if (!el) throw new Error('no logo element in the header');
    // put it on white so a transparent mark is judged the way it will be shown
    await el.evaluate((n) => {
      n.style.background = '#fff';
    });
    const file = `${id}.png`;
    await el.screenshot({ path: join(root, 'public/logos', file), omitBackground: false });
    manifest[id] = file;
    console.log(`✓ ${id}`);
  } catch (e) {
    console.log(`✗ ${id}: ${e.message.split('\n')[0]}`);
  }
}
await browser.close();
writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n');
