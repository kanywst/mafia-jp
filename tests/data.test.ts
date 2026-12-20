import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  outcomeOf,
  slug,
  statusDetail,
  families,
  members,
  membersOf,
  fileNo,
  ranking,
  lineage,
  chartLetter,
  type LNode,
} from '../src/lib/data';

test('outcomeOf reads the leading word', () => {
  assert.equal(outcomeOf('listed: TSE Prime 6098'), 'listed');
  assert.equal(outcomeOf('Acquired by KDDI (2017)'), 'acquired');
  assert.equal(outcomeOf('merged into Persol Career'), 'acquired');
  assert.equal(outcomeOf('delisted 2025'), 'closed');
  assert.equal(outcomeOf('private'), 'private');
});

test('slug drops company suffixes and accents', () => {
  assert.equal(slug('LIFULL Co., Ltd.'), 'lifull');
  assert.equal(slug('Link and Motivation Inc.'), 'link-and-motivation');
  assert.equal(slug('Café K.K.'), 'cafe');
});

test('statusDetail localises markets', () => {
  assert.equal(statusDetail('en', 'listed: TSE Prime 6098'), 'TSE Prime 6098');
  assert.equal(statusDetail('ja', 'listed: TSE Growth 4170'), '東証グロース 4170');
  assert.equal(statusDetail('en', 'Acquired by KDDI (2017)'), 'by KDDI (2017)');
  assert.equal(statusDetail('ja', 'Acquired by KDDI (2017)'), '買収: KDDI (2017)');
  assert.equal(statusDetail('en', 'merged into Persol Career'), 'into Persol Career');
  assert.equal(statusDetail('ja', 'merged into Persol Career'), '合併: Persol Career');
});

test('file numbers are unique and stable in shape', () => {
  const nos = members.map(fileNo);
  assert.equal(new Set(nos).size, nos.length);
  for (const n of nos) assert.match(n, /^[A-Z]{3}-(\d{3}|X\d+)$/);
});

test('every member belongs to at least one family on file', () => {
  const ids = new Set(families.map((f) => f.id));
  for (const m of members) assert.ok(m.origins.some((o) => ids.has(o.id)), m.id);
});

test('ranking counts match membersOf', () => {
  for (const r of ranking) assert.equal(r.founders, membersOf(r.family.id).length);
});

test('chart letters follow founding order', () => {
  const sorted = families.slice().sort((a, b) => a.founded - b.founded || a.id.localeCompare(b.id));
  sorted.forEach((f, i) => assert.equal(chartLetter.get(f.id), String.fromCharCode(65 + i)));
});

test('lineage draws every family once and every founded company at least once', () => {
  const famSeen: string[] = [];
  const memSeen = new Set<string>();
  const walk = (n: LNode) => {
    if (n.kind === 'family') famSeen.push(n.family.id);
    if (n.kind === 'company') {
      memSeen.add(slug(n.company.name_en));
      if (n.family && !n.ref) famSeen.push(n.family.id);
    }
    n.children.forEach(walk);
  };
  walk(lineage);
  assert.equal(new Set(famSeen).size, famSeen.length, 'a family is expanded twice');
  assert.deepEqual(new Set(famSeen), new Set(families.map((f) => f.id)));
  for (const m of members) for (const c of m.companies) assert.ok(memSeen.has(slug(c.name_en)), `${m.id}: ${c.name_en}`);
});

test('shortName drops parentheticals and honours overrides', async () => {
  const { shortName, families: fs } = await import('../src/lib/data');
  const line = fs.find((f) => f.id === 'line');
  if (line) assert.equal(shortName('en', line), 'LINE');
  for (const f of fs) assert.ok(!/[(（]/.test(shortName('en', f)), `${f.id}: ${shortName('en', f)}`);
});

test('longest chain links each family to the next through a member who founded it', async () => {
  const { longestChain, familyOfCompany } = await import('../src/lib/data.ts');
  for (let i = 0; i < longestChain.length; i++) {
    const h = longestChain[i];
    if (i > 0) assert.equal(h.from.id, longestChain[i - 1].to.id);
    assert.ok(h.member.origins.some((o) => o.id === h.from.id));
    assert.ok(h.member.companies.some((c) => familyOfCompany(c)?.id === h.to.id));
  }
  assert.equal(new Set([longestChain[0]?.from.id, ...longestChain.map((h) => h.to.id)]).size, longestChain.length + 1, 'no family twice');
});
