// One-off importer: merges research batches (JSON files in the given directory)
// into src/data/families.json and src/data/members.json.
// Usage: node scripts/merge-raw.mjs <dir-with-batches> [more dirs...]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dirs = process.argv.slice(2);
if (!dirs.length) throw new Error('usage: node scripts/merge-raw.mjs <dir> [dir...]');

const slug = (s) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const families = new Map();
const members = new Map();
const keyOf = (f) => (f.person_ja || f.person_en).replace(/\s/g, '');

const uniqBy = (arr, key) => {
  const seen = new Map();
  for (const x of arr) if (!seen.has(key(x))) seen.set(key(x), x);
  return [...seen.values()];
};

// same page twice: keep one entry, preferring the one that carries a quote
const dedupeSources = (arr) => {
  const by = new Map();
  for (const s of arr) {
    const p = by.get(s.url);
    if (!p || (!p.quote && s.quote)) by.set(s.url, s);
  }
  return [...by.values()];
};

for (const [dir, file] of dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => [d, f]))) {
  const batch = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  for (const o of batch.origins ?? []) {
    const prev = families.get(o.id);
    families.set(o.id, prev ? { ...o, ...prev, sources: uniqBy([...prev.sources, ...(o.sources ?? [])], (s) => s.url) } : o);
  }
  for (const f of batch.founders ?? []) {
    const k = keyOf(f);
    const prev = members.get(k);
    if (!prev) {
      members.set(k, { id: slug(f.person_en), ...f, sources: dedupeSources(f.sources) });
      continue;
    }
    prev.origins = uniqBy([...prev.origins, ...f.origins], (o) => o.id);
    prev.companies = uniqBy([...prev.companies, ...f.companies], (c) => c.name_ja || c.name_en);
    prev.sources = dedupeSources([...prev.sources, ...f.sources]);
    if (prev.confidence !== 'high' && f.confidence === 'high') prev.confidence = 'high';
  }
}

// two different people can share a romanised name: suffix the later one with their first company
const ids = new Set();
for (const m of members.values()) {
  if (ids.has(m.id)) m.id = `${m.id}-${slug(m.companies[0].name_en)}`;
  ids.add(m.id);
}

const out = (p, v) => writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
const fam = [...families.values()].sort((a, b) => a.founded - b.founded);
const mem = [...members.values()].sort((a, b) => a.id.localeCompare(b.id));
out('src/data/families.json', fam);
out('src/data/members.json', mem);

const famIds = new Set(fam.map((f) => f.id));
const orphanOrigins = new Set(mem.flatMap((m) => m.origins.map((o) => o.id)).filter((id) => !famIds.has(id)));
console.log(`families: ${fam.length}, members: ${mem.length}`);
if (orphanOrigins.size) console.log(`origins without a family record: ${[...orphanOrigins].join(', ')}`);
