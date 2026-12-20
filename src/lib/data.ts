import familiesJson from '../data/families.json';
import membersJson from '../data/members.json';
import logosJson from '../data/logos.json';
import metaJson from '../data/families-meta.json';

export type Source = { url: string; title: string; publisher?: string; quote?: string };
export type Family = {
  id: string;
  name_en: string;
  name_ja: string;
  founded: number;
  founder_en: string | null;
  founder_ja: string | null;
  url: string;
  status: string;
  sources: Source[];
};
export type Company = {
  name_en: string;
  name_ja: string;
  founded: number | null;
  url: string | null;
  role: string | null;
  category: string;
  status: string;
};
export type Member = {
  id: string;
  aliases?: string[];
  person_en: string;
  person_ja: string;
  origins: { id: string; period: string | null; role: string | null }[];
  companies: Company[];
  sources: Source[];
  confidence: 'high' | 'medium';
};

export type Outcome = 'listed' | 'acquired' | 'closed' | 'private';
export const outcomeOf = (status: string): Outcome => {
  const s = status.toLowerCase();
  if (s.startsWith('listed')) return 'listed';
  if (s.startsWith('acquired') || s.startsWith('merged')) return 'acquired';
  if (s.startsWith('closed') || s.startsWith('dissolved') || s.startsWith('delisted')) return 'closed';
  return 'private';
};

export const slug = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(inc|co|ltd|corp|corporation|k\.?k|llc)\b\.?/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const companyId = (c: Pick<Company, 'name_en'>) => slug(c.name_en);

const meta = metaJson as Record<string, { code?: string; short_en?: string; short_ja?: string; color?: string }>;
const logos = logosJson as Record<string, string>;
export const logoOf = (id: string): string | null => logos[id] ?? null;

export const families = (familiesJson as Family[]).slice().sort((a, b) => a.founded - b.founded || a.id.localeCompare(b.id));
export const members = membersJson as Member[];

/** Chart letter, in founding order, like the lettered exhibits of the 1963 hearings. */
export const chartLetter = new Map(families.map((f, i) => [f.id, String.fromCharCode(65 + i)]));
export const familyById = new Map(families.map((f) => [f.id, f]));
/** Display name for a family: the meta override, else the name without its parenthetical and legal suffix. */
const trim = (s: string) =>
  s
    .replace(/\s*[(（].*?[)）]\s*/g, ' ')
    .replace(/,?\s*(Inc\.|Co\.,? Ltd\.|Ltd\.|Corporation|Holdings)$/i, '')
    .replace(/^株式会社|株式会社$/g, '')
    .trim();
export const shortName = (lang: 'en' | 'ja', f: Family) =>
  (lang === 'ja' ? meta[f.id]?.short_ja : meta[f.id]?.short_en) ?? trim(lang === 'ja' ? f.name_ja : f.name_en);
/** The family's brand colour, used to tell lineages apart in charts. */
export const colorOf = (familyId: string) => meta[familyId]?.color ?? '#7a8494';
const autoCode = (id: string) => id.replace(/[^a-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
export const codeOf = (familyId: string) => meta[familyId]?.code ?? autoCode(familyId);

/** earliest founding year among a member's companies */
export const firstYear = (m: Member) => Math.min(...m.companies.map((c) => c.founded ?? 9999));

export const membersOf = (familyId: string) =>
  members.filter((m) => m.origins.some((o) => o.id === familyId)).sort((a, b) => firstYear(a) - firstYear(b) || a.id.localeCompare(b.id));

/** File number: home-family code + position in that family by founding year. Stable for a given dataset. */
const fileNos = new Map<string, string>();
for (const f of families) {
  membersOf(f.id).forEach((m, i) => {
    if (!fileNos.has(m.id) && m.origins[0]?.id === f.id) fileNos.set(m.id, `${codeOf(f.id)}-${String(i + 1).padStart(3, '0')}`);
  });
}
for (const m of members) if (!fileNos.has(m.id)) fileNos.set(m.id, `${codeOf(m.origins[0].id)}-X${m.id.length}`);
export const fileNo = (m: Member) => fileNos.get(m.id)!;

export const bestOutcome = (m: Member): Outcome => {
  const order: Outcome[] = ['listed', 'acquired', 'private', 'closed'];
  const outs = m.companies.map((c) => outcomeOf(c.status));
  return order.find((o) => outs.includes(o)) ?? 'private';
};

export function groupCompanies(people: Member[]) {
  const groups = new Map<string, { c: Company; founders: Member[] }>();
  for (const m of people) for (const c of m.companies) {
    const id = companyId(c);
    const group = groups.get(id);
    if (group) group.founders.push(m);
    else groups.set(id, { c, founders: [m] });
  }
  return groups;
}
export const companies = groupCompanies(members);

export type Rank = { family: Family; founders: number; listed: number; acquired: number; crossovers: number };
export const ranking: Rank[] = families.map((family) => {
  const ms = membersOf(family.id);
  const comps = [...groupCompanies(ms).values()].map(x => x.c);
  return {
    family,
    founders: ms.length,
    listed: comps.filter((c) => outcomeOf(c.status) === 'listed').length,
    acquired: comps.filter((c) => outcomeOf(c.status) === 'acquired').length,
    crossovers: ms.filter((m) => m.origins.length > 1).length,
  };
});

/** Pairs of families that share members, for the crossover chart. */
export const crossovers = (() => {
  const pairs = new Map<string, { a: string; b: string; members: Member[] }>();
  for (const m of members) {
    const ids = [...new Set(m.origins.map((o) => o.id))].filter((id) => familyById.has(id));
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const [a, b] = [ids[i], ids[j]].sort();
        const k = `${a}|${b}`;
        if (!pairs.has(k)) pairs.set(k, { a, b, members: [] });
        pairs.get(k)!.members.push(m);
      }
  }
  return [...pairs.values()];
})();

/** A member's company that is itself a family in this project (second generation). */
export const companyAsFamily = (c: Company): Family | null => familyOfCompany(c);

export const years = (() => {
  const ys = members.flatMap((m) => m.companies.map((c) => c.founded).filter((y): y is number => !!y));
  return { min: Math.min(...ys, ...families.map((f) => f.founded)), max: Math.max(...ys) };
})();

const MARKETS_JA: [RegExp, string][] = [
  [/TSE Prime/gi, '東証プライム'],
  [/TSE Growth/gi, '東証グロース'],
  [/TSE Standard/gi, '東証スタンダード'],
  [/TSE Mothers|Mothers/gi, 'マザーズ'],
  [/TSE First Section|TSE 1st/gi, '東証一部'],
  [/acquired by/gi, '買収:'],
  [/merged into/gi, '合併:'],
  [/private/gi, '非上場'],
  [/closed/gi, '解散'],
];
/** The part of a status after its outcome word, e.g. "TSE Prime 6098". */
export const statusDetail = (lang: 'en' | 'ja', status: string) => {
  const acquired = status.match(/^acquired\s+by\s+(.+)$/i);
  const merged = status.match(/^merged\s+into\s+(.+)$/i);
  if (acquired) return lang === 'ja' ? `買収: ${acquired[1]}` : `by ${acquired[1]}`;
  if (merged) return lang === 'ja' ? `合併: ${merged[1]}` : `into ${merged[1]}`;
  let s = status.replace(/^(listed|private|acquired|closed|dissolved|delisted)\s*[:,(-]?\s*/i, '');
  if (lang === 'ja') for (const [re, ja] of MARKETS_JA) s = s.replace(re, ja);
  return s.trim();
};

/* ---------- lineage: family -> alumni companies -> (if that company is a family) its alumni ... ---------- */
export type LNode =
  | { kind: 'root'; children: LNode[] }
  | { kind: 'family'; family: Family; children: LNode[] }
  | { kind: 'company'; company: Company; member: Member; family: Family | null; ref: boolean; children: LNode[] };

const plain = (s: string) => s.replace(/\s*[(（].*?[)）]/g, '').replace(/^株式会社|株式会社$/g, '').trim();
export const familyOfCompany = (c: Company) =>
  families.find((f) => slug(plain(f.name_en)) === slug(plain(c.name_en)) || plain(f.name_ja) === plain(c.name_ja)) ?? null;

/** families that are not themselves a company founded by someone on file */
export const rootFamilies = families.filter((f) => !members.some((m) => m.companies.some((c) => familyOfCompany(c)?.id === f.id)));

export const lineage = (() => {
  const expanded = new Set<string>();
  const kids = (f: Family): LNode[] => {
    expanded.add(f.id);
    // one node per company: co-founders from the same family share it
    const seen = new Map<string, { c: Company; m: Member }>();
    for (const m of membersOf(f.id)) for (const c of m.companies) if (!seen.has(companyId(c))) seen.set(companyId(c), { c, m });
    return [...seen.values()]
      .sort((a, b) => (a.c.founded ?? 9999) - (b.c.founded ?? 9999))
      .map(({ c, m }): LNode => {
        const g = familyOfCompany(c);
        if (g && g.id !== f.id && !expanded.has(g.id)) return { kind: 'company', company: c, member: m, family: g, ref: false, children: kids(g) };
        return { kind: 'company', company: c, member: m, family: g && g.id !== f.id ? g : null, ref: !!g && g.id !== f.id, children: [] };
      });
  };
  // expand roots by founding order; a family reachable from an earlier root is drawn under it, not again
  const roots: LNode[] = [];
  for (const f of [...rootFamilies, ...families.filter((x) => !rootFamilies.includes(x))]) {
    if (expanded.has(f.id)) continue;
    roots.push({ kind: 'family', family: f, children: kids(f) });
  }
  return { kind: 'root', children: roots } as LNode;
})();

export const generationCount = (() => {
  const depth = (n: LNode): number => 1 + Math.max(0, ...n.children.map(depth));
  return depth(lineage) - 1;
})();

/* ---------- family-to-family links: a member of `from` founded the company that is `to` ---------- */
export type Hop = { from: Family; to: Family; member: Member };
export const hops: Hop[] = members.flatMap((m) =>
  m.origins.flatMap((o) => {
    const from = familyById.get(o.id);
    if (!from) return [];
    return m.companies.map((c) => familyOfCompany(c)).filter((g): g is Family => !!g && g.id !== from.id).map((to) => ({ from, to, member: m }));
  }),
);

/** The longest chain of families, each founded by someone from the previous one. */
export const longestChain = (() => {
  let best: Hop[] = [];
  const walk = (f: Family, path: Hop[], seen: Set<string>) => {
    if (path.length > best.length) best = path;
    for (const h of hops.filter((x) => x.from.id === f.id && !seen.has(x.to.id))) walk(h.to, [...path, h], new Set([...seen, h.to.id]));
  };
  for (const f of families) walk(f, [], new Set([f.id]));
  return best;
})();

/** Maximal chains of families (start has no parent on file, end has no child), longest first. */
export const chains = (() => {
  const out: Hop[][] = [];
  const walk = (f: Family, path: Hop[], seen: Set<string>) => {
    const next = hops.filter((x) => x.from.id === f.id && !seen.has(x.to.id));
    if (!next.length) {
      if (path.length) out.push(path);
      return;
    }
    // one hop per destination family
    for (const h of [...new Map(next.map((x) => [x.to.id, x])).values()]) walk(h.to, [...path, h], new Set([...seen, h.to.id]));
  };
  for (const f of families.filter((x) => !hops.some((h) => h.to.id === x.id))) walk(f, [], new Set([f.id]));
  return out.sort((a, b) => b.length - a.length || a[0].from.founded - b[0].from.founded);
})();

/** Every company founded by someone from this family, oldest first. */
export const alumniCompanies = (familyId: string) =>
  membersOf(familyId)
    .flatMap((m) => m.companies.map((c) => ({ m, c })))
    .sort((a, b) => (a.c.founded ?? 9999) - (b.c.founded ?? 9999));
