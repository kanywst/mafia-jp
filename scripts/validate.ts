// Structural gate for src/data/. Runs in CI before the build.
// Checks what the TypeScript types cannot: required fields, id references,
// source rules, unique slugs, logo files and plausible years.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import families from '../src/data/families.json' with { type: 'json' };
import members from '../src/data/members.json' with { type: 'json' };
import logos from '../src/data/logos.json' with { type: 'json' };
import meta from '../src/data/families-meta.json' with { type: 'json' };

const root = new URL('..', import.meta.url).pathname;
const errors: string[] = [];
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);
const THIS_YEAR = new Date().getUTCFullYear();
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const URL_RE = /^https?:\/\/[^\s]+$/;
const STATUS = /^(listed|acquired|merged|private|closed|dissolved|delisted)\b/i;
const BANNED = /\b(TODO|TBD|FIXME|lorem ipsum|placeholder)\b|example\.(org|com|co\.jp)/i;

type Src = { url?: string; title?: string; quote?: string };
const checkSources = (where: string, sources: Src[] | undefined, needQuote: boolean) => {
  if (!sources?.length) return fail(where, 'no sources');
  const seen = new Set<string>();
  for (const s of sources) {
    if (!s.url || !URL_RE.test(s.url)) fail(where, `bad source url ${s.url}`);
    if (!s.title?.trim()) fail(where, `source without title ${s.url}`);
    if (s.url && seen.has(s.url)) fail(where, `duplicate source ${s.url}`);
    if (s.url) seen.add(s.url);
    if (s.url && /wikipedia\.org/.test(s.url) && sources.length === 1) fail(where, 'Wikipedia is the only source');
  }
  if (needQuote && !sources.some((s) => s.quote?.trim())) fail(where, 'no source carries a quote');
};

const famIds = new Set<string>();
for (const f of families) {
  const w = `family ${f.id}`;
  if (!SLUG.test(f.id)) fail(w, 'id is not a slug');
  if (famIds.has(f.id)) fail(w, 'duplicate id');
  famIds.add(f.id);
  if (!f.name_en?.trim() || !f.name_ja?.trim()) fail(w, 'missing name');
  if (!(f.founded >= 1850 && f.founded <= THIS_YEAR)) fail(w, `implausible founded ${f.founded}`);
  if (!URL_RE.test(f.url)) fail(w, 'bad url');
  checkSources(w, f.sources, false);
}
// codes come from families-meta.json or are derived from the id; either way they must not collide
const codeOf = (id: string) => (meta as Record<string, { code?: string; color?: string }>)[id]?.code ?? id.replace(/[^a-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
const codes = families.map((f) => codeOf(f.id));
for (const c of new Set(codes)) if (codes.filter((x) => x === c).length > 1) fail('families', `code ${c} is used by ${families.filter((f) => codeOf(f.id) === c).map((f) => f.id).join(', ')}`);

const memIds = new Set<string>();
const names = new Set<string>();
for (const m of members) {
  const w = `member ${m.id}`;
  if (!SLUG.test(m.id)) fail(w, 'id is not a slug');
  if (memIds.has(m.id)) fail(w, 'duplicate id');
  memIds.add(m.id);
  const nk = m.person_ja.replace(/\s/g, '');
  if (names.has(nk)) fail(w, `duplicate person ${m.person_ja}`);
  names.add(nk);
  if (!m.person_en?.trim() || !m.person_ja?.trim()) fail(w, 'missing name');
  if (!['high', 'medium'].includes(m.confidence)) fail(w, `confidence ${m.confidence}`);
  if (!m.origins.length) fail(w, 'no origins');
  if (!m.origins.some((o) => famIds.has(o.id))) fail(w, 'no origin is a family on file');
  if (!m.companies.length) fail(w, 'no companies');
  // one ticker is one company, however its name is written
  const listed = m.companies.map((c) => c.status).filter((s) => s.startsWith('listed'));
  if (new Set(listed).size !== listed.length) fail(w, 'the same listed company appears twice');
  for (const c of m.companies) {
    const cw = `${w} / ${c.name_en}`;
    if (!c.name_en?.trim() || !c.name_ja?.trim()) fail(cw, 'missing company name');
    if (c.founded != null && !(c.founded >= 1900 && c.founded <= THIS_YEAR)) fail(cw, `implausible founded ${c.founded}`);
    if (c.url != null && !URL_RE.test(c.url)) fail(cw, `bad url ${c.url}`);
    if (!STATUS.test(c.status)) fail(cw, `status must start with an outcome word: "${c.status}"`);
    if (!c.category?.trim()) fail(cw, 'no category');
  }
  checkSources(w, m.sources, true);
  if (BANNED.test(JSON.stringify(m))) fail(w, 'placeholder text');
}

for (const f of families) if (!members.some((m) => m.origins.some((o) => o.id === f.id))) fail(`family ${f.id}`, 'nobody on file came from it');
for (const id of Object.keys(meta)) if (!famIds.has(id)) fail('families-meta.json', `code for unknown family ${id}`);

for (const [id, file] of Object.entries(logos as Record<string, string>)) {
  if (!existsSync(join(root, 'public/logos', file))) fail(`logo ${id}`, `missing file public/logos/${file}`);
}

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  console.error(`\n${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`✓ ${families.length} families, ${members.length} members, ${Object.keys(logos).length} logos`);
