// Fetches a square brand mark for every company on file into public/logos/ and
// records it in src/data/logos.json. Source order per company:
//   1. an entry in scripts/logo-overrides.json (a Commons file or a direct URL)
//   2. the company site's apple-touch-icon (square, opaque, usually 180px)
//   3. the largest <link rel="icon"> that is PNG or SVG and at least 64px
// Existing logos are kept unless --force is given. Run, then eyeball /logos-sheet/.
//   node scripts/fetch-logos.mjs [--force] [--only id,id]
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const families = readJson('src/data/families.json');
const members = readJson('src/data/members.json');
const manifest = readJson('src/data/logos.json');
const overrides = existsSync(join(root, 'scripts/logo-overrides.json')) ? readJson('scripts/logo-overrides.json') : {};
const force = process.argv.includes('--force');
const onlyArg = process.argv.find((a) => a.startsWith('--only'));
const only = onlyArg ? new Set(process.argv[process.argv.indexOf(onlyArg) + 1].split(',')) : null;
const dir = join(root, 'public/logos');
mkdirSync(dir, { recursive: true });

// must match src/lib/data.ts slug()
const slug = (s) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(inc|co|ltd|corp|corporation|k\.?k|llc)\b\.?/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const targets = new Map();
for (const f of families) targets.set(f.id, { name: f.name_en, url: f.url });
for (const m of members) for (const c of m.companies) if (!targets.has(slug(c.name_en))) targets.set(slug(c.name_en), { name: c.name_en, url: c.url });

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const get = async (url, ms = 15000) => {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { headers: { 'user-agent': UA, accept: '*/*' }, redirect: 'follow', signal: ctl.signal });
  } finally {
    clearTimeout(t);
  }
};

const extOf = (type, url) => {
  if (/svg/.test(type) || /\.svg(\?|$)/i.test(url)) return 'svg';
  if (/png/.test(type) || /\.png(\?|$)/i.test(url)) return 'png';
  if (/jpe?g/.test(type) || /\.jpe?g(\?|$)/i.test(url)) return 'jpg';
  if (/webp/.test(type) || /\.webp(\?|$)/i.test(url)) return 'webp';
  return null;
};

// an .ico is a directory of images; modern ones embed PNGs. Return the largest PNG entry.
const icoLargestPng = (buf) => {
  if (buf.length < 6 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) return null;
  let best = null;
  for (let i = 0; i < buf.readUInt16LE(4); i++) {
    const e = 6 + i * 16;
    const w = buf[e] || 256;
    const size = buf.readUInt32LE(e + 8);
    const off = buf.readUInt32LE(e + 12);
    const img = buf.subarray(off, off + size);
    if (img.length > 8 && img.readUInt32BE(0) === 0x89504e47 && (!best || w > best.w)) best = { w, img };
  }
  return best?.img ?? null;
};

const pngSize = (buf) =>
  buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47 ? { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) } : null;

// white-on-transparent SVGs vanish on the white plate
const whiteOnly = (svg) => {
  const fills = [...svg.matchAll(/(?:fill|stop-color)\s*[:=]\s*"?\s*(#[0-9a-f]{3,8}|white|rgb\([^)]*\))/gi)].map((m) => m[1].toLowerCase());
  return fills.length > 0 && fills.every((f) => /^(#fff(fff)?(ff)?|white|rgb\(255,\s*255,\s*255\))$/.test(f));
};

async function save(id, url) {
  const res = await get(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const type = res.headers.get('content-type') ?? '';
  let ext = extOf(type, url);
  let buf = Buffer.from(await res.arrayBuffer());
  if (!ext && (/icon/.test(type) || /\.ico(\?|$)/i.test(url))) {
    const png = icoLargestPng(buf);
    if (!png) throw new Error(`ico without a png entry ${url}`);
    buf = png;
    ext = 'png';
  }
  if (!ext) throw new Error(`not an image: ${type} ${url}`);
  // trust the bytes, not the URL: some sites answer a missing icon with a 200 HTML page
  const magic = {
    png: (b) => b.length > 8 && b.readUInt32BE(0) === 0x89504e47,
    jpg: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8,
    webp: (b) => b.length > 12 && b.toString('latin1', 8, 12) === 'WEBP',
    svg: (b) => /<svg[\s>]/i.test(b.toString('utf8', 0, 4000)),
  };
  if (!magic[ext](buf)) throw new Error(`body is not ${ext} ${url}`);
  if (buf.length < 300) throw new Error(`too small (${buf.length}B) ${url}`);
  if (ext === 'svg') {
    const s = buf.toString('utf8');
    if (!/<svg[\s>]/i.test(s)) throw new Error(`not svg markup ${url}`);
    if (/<script/i.test(s)) throw new Error(`svg with script ${url}`);
    if (whiteOnly(s)) throw new Error(`white-only svg ${url}`);
  }
  if (ext === 'png') {
    const sz = pngSize(buf);
    if (sz && Math.min(sz.w, sz.h) < 64) throw new Error(`png ${sz.w}x${sz.h} too small ${url}`);
  }
  for (const e of ['svg', 'png', 'jpg', 'webp']) if (existsSync(join(dir, `${id}.${e}`))) unlinkSync(join(dir, `${id}.${e}`));
  writeFileSync(join(dir, `${id}.${ext}`), buf);
  return `${id}.${ext}`;
}

const commons = (file) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`;

async function fromSite(site) {
  const res = await get(site);
  if (!res.ok) throw new Error(`${res.status} ${site}`);
  const html = (await res.text()).slice(0, 400000);
  const base = res.url;
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const attr = (tag, a) => tag.match(new RegExp(`\\b${a}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1];
  const cands = [];
  for (const l of links) {
    const rel = (attr(l, 'rel') ?? '').toLowerCase();
    const href = attr(l, 'href');
    if (!href || !/icon/.test(rel)) continue;
    const abs = new URL(href.replace(/&amp;/g, '&'), base).href;
    const size = Number((attr(l, 'sizes') ?? '').split('x')[0]) || 0;
    let score = size;
    if (/apple-touch-icon/.test(rel)) score += 1000;
    if (/\.svg(\?|$)/i.test(abs) || /svg/.test(attr(l, 'type') ?? '')) score += 500;
    cands.push({ abs, score });
  }
  cands.push({ abs: new URL('/apple-touch-icon.png', base).href, score: 900 });
  // the site's own logo image in the page head/header: a wordmark, but the real mark
  const head = html.slice(0, 120000);
  for (const m of head.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const src = attr(tag, 'src') ?? attr(tag, 'data-src');
    if (!src || src.startsWith('data:')) continue;
    const hay = `${src} ${attr(tag, 'alt') ?? ''} ${attr(tag, 'class') ?? ''} ${attr(tag, 'id') ?? ''}`.toLowerCase();
    if (!/logo/.test(hay)) continue;
    const abs = new URL(src.replace(/&amp;/g, '&'), base).href;
    cands.push({ abs, score: /\.svg(\?|$)/i.test(abs) ? 400 : 300 });
    break;
  }
  // .ico last: only useful when it carries a large PNG entry
  for (const c of cands) if (/\.ico(\?|$)/i.test(c.abs)) c.score = 100;
  cands.sort((a, b) => b.score - a.score);
  return cands.map((c) => c.abs);
}

const results = { ok: [], failed: [] };
const queue = [...targets].filter(([id]) => (!only || only.has(id)) && (force || !manifest[id] || !existsSync(join(dir, manifest[id]))));
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const [id, t] = queue.shift();
      const tries = [];
      const o = overrides[id];
      if (o?.commons) tries.push(commons(o.commons));
      if (o?.url) tries.push(o.url);
      if (!o?.skip) {
        const site = o?.site ?? t.url;
        if (site) {
          try {
            tries.push(...(await fromSite(site)));
          } catch (e) {
            tries.push(`!${e.message}`);
          }
        }
      }
      let done = null;
      const errs = [];
      for (const u of tries) {
        if (u.startsWith('!')) {
          errs.push(u.slice(1));
          continue;
        }
        try {
          done = await save(id, u);
          break;
        } catch (e) {
          errs.push(e.message);
        }
      }
      if (done) {
        manifest[id] = done;
        results.ok.push(`${id} <- ${done}`);
      } else results.failed.push(`${id} (${t.name}): ${errs.slice(0, 2).join(' | ') || 'no url'}`);
    }
  }),
);

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(root, 'src/data/logos.json'), JSON.stringify(sorted, null, 2) + '\n');
console.log(`fetched ${results.ok.length}, failed ${results.failed.length}, on file ${Object.keys(sorted).length}/${targets.size}`);
for (const f of results.failed) console.log(`  ✗ ${f}`);
