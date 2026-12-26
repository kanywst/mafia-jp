export type Lang = 'en' | 'ja';
// import.meta.env only exists under Vite; unit tests import this file directly
const BASE = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');

/** path is site-relative without the base, e.g. "families/recruit/" or "" */
export const href = (lang: Lang, path = '') => `${BASE}/${lang === 'ja' ? 'ja/' : ''}${path}`;

const dict = {
  site: { en: 'paypals-of-japan', ja: 'paypals-of-japan' },
  tagline: {
    en: 'Who left Japan’s tech companies and founded their own',
    ja: '日本のIT企業を出て、会社を作った人たち',
  },
  nav_families: { en: 'Families', ja: '出身企業' },
  nav_compare: { en: 'Compare', ja: '比較' },
  nav_lineage: { en: 'Family tree', ja: '系譜' },
  nav_timeline: { en: 'Timeline', ja: '年表' },
  nav_people: { en: 'People', ja: '人物' },
  nav_about: { en: 'Sources', ja: '出典と方法' },
  home_title: { en: 'Japan’s tech mafias', ja: '日本のテック・マフィア' },
  home_deck: {
    en: 'PayPal had its mafia. In Japan, Recruit, DeNA, CyberAgent and others each sent out a line of people who went on to found companies. Every person here links to the page that says where they worked.',
    ja: 'PayPal にマフィアがいたように、日本にもリクルート、DeNA、サイバーエージェントなどから起業家が次々に出ている。載せた人には全員、出身を書いたページへのリンクを付けた。',
  },
  search_label: { en: 'Find a person or company', ja: '人物・会社を探す' },
  search_ph: { en: 'e.g. Mercari, 山田進太郎', ja: '例: メルカリ、山田進太郎' },
  search_go: { en: 'Search', ja: '探す' },
  chain_title: { en: 'Families that came out of families', ja: '起業家を輩出した企業の系譜' },
  chain_deck: {
    en: 'Each company was founded by someone from the one on its left, and has produced founders of its own.',
    ja: '右の会社は左の会社の出身者が作り、そこからも起業家が出ている。',
  },
  families_title: { en: 'Families', ja: '出身企業' },
  families_deck: {
    en: 'Companies whose former employees founded at least one company. The bar is the number of founders on file.',
    ja: '出身者が会社を作った企業。棒の長さは収録した創業者の数。',
  },
  sort_founders: { en: 'Most founders', ja: '創業者が多い順' },
  sort_listed: { en: 'Most listed', ja: '上場が多い順' },
  sort_oldest: { en: 'Oldest', ja: '古い順' },
  cross_title: { en: 'People who passed through two families', ja: '複数の企業に在籍した起業家' },
  cross_deck: {
    en: 'Founders whose careers ran through more than one company on this site.',
    ja: '経歴の中に、この名鑑の出身企業が複数ある人。',
  },
  family_of: { en: 'Alumni of', ja: '出身' },
  founded_by: { en: 'Founded', ja: '設立' },
  by: { en: 'by', ja: '創業' },
  n_founders: { en: 'founders', ja: '人の創業者' },
  n_listed: { en: 'listed', ja: '社が上場' },
  n_acquired: { en: 'acquired', ja: '社が買収' },
  n_companies: { en: 'companies', ja: '社' },
  view_orbit: { en: 'Orbit', ja: '軌道' },
  view_list: { en: 'List', ja: '一覧' },
  orbit_deck: {
    en: 'Each ring is a decade. Companies sit on the ring of the year they were founded; the outline shows what became of them.',
    ja: '輪は10年ごと。会社は設立した年代の輪に並び、枠の色がその後を表す。',
  },
  listed: { en: 'Listed', ja: '上場' },
  acquired: { en: 'Acquired', ja: '買収' },
  private: { en: 'Private', ja: '非上場' },
  closed: { en: 'Closed', ja: '解散' },
  col_person: { en: 'Founder', ja: '創業者' },
  col_at: { en: 'At the family', ja: '在籍時' },
  col_founded: { en: 'Founded', ja: '作った会社' },
  also_in: { en: 'Also from', ja: 'ほかの出身' },
  came_from: { en: 'Came from', ja: '出身' },
  companies: { en: 'Companies founded', ja: '作った会社' },
  sources: { en: 'Sources', ja: '出典' },
  sources_deck: {
    en: 'The quoted line is the one that names the earlier employer.',
    ja: '引用は、前の勤め先を書いている箇所。',
  },
  confidence_high: { en: 'From the person or the company', ja: '本人・会社の発信' },
  confidence_medium: { en: 'From press coverage', ja: '報道による' },
  same_family: { en: 'Others from', ja: '同じ出身' },
  is_family: { en: 'Its own alumni', ja: 'この会社の出身者' },
  timeline_title: { en: 'Timeline', ja: '年表' },
  timeline_deck: {
    en: 'One row per family. Each logo is a company founded by someone from that family, placed at its founding year.',
    ja: '1行が1つの一家。ロゴは出身者が作った会社で、設立した年の位置に置いた。',
  },
  family_born: { en: 'Family founded', ja: '一家の設立' },
  people_title: { en: 'People', ja: '人物' },
  people_deck: { en: 'Everyone on file, with the companies they founded.', ja: '収録した全員と、作った会社。' },
  filter: { en: 'Filter by name or company', ja: '名前・会社名で絞り込む' },
  filter_family: { en: 'Family', ja: '出身' },
  filter_outcome: { en: 'Outcome', ja: 'その後' },
  clear: { en: 'Clear filters', ja: '条件を外す' },
  showing: { en: 'Showing', ja: '表示中' },
  no_match: { en: 'Nobody matches these filters. Clear one of them or try a company name.', ja: '条件に合う人はいない。条件を一つ外すか、会社名で探してみて。' },
  lineage_title: { en: 'Family tree', ja: '系譜' },
  lineage_deck: {
    en: 'Read left to right. When a company founded by an alumnus has alumni of its own, its branch keeps going.',
    ja: '左から右へ読む。出身者が作った会社からさらに起業家が出ていれば、枝はその先へ伸びる。',
  },
  generation: { en: 'Generation', ja: '世代' },
  about_title: { en: 'Sources and method', ja: '出典と調べ方' },
  lang_other: { en: '日本語', ja: 'English' },
  footer_note: {
    en: '“Mafia” is the word Silicon Valley used for PayPal’s alumni. Everyone here is an entrepreneur, not a criminal.',
    ja: '「マフィア」は PayPal の出身者を指してシリコンバレーで使われた言葉。載っているのは起業家で、犯罪者ではない。',
  },
  correction: { en: 'Report a correction', ja: '訂正を報告' },
  as_of: { en: 'Data as of', ja: 'データ時点' },
  more: { en: 'more', ja: '社ほか' },
} as const;

export type Key = keyof typeof dict;
export const t = (lang: Lang, key: Key) => dict[key][lang];

export const nameOf = (lang: Lang, x: { name_en: string; name_ja: string }) => (lang === 'ja' ? x.name_ja : x.name_en);
/** A company name without its legal form, for plates and lists. */
export const coName = (lang: Lang, x: { name_en: string; name_ja: string }) =>
  nameOf(lang, x)
    .replace(/^(株式会社|合同会社)\s*|\s*(株式会社|合同会社)(?=\s*[(（]|$)/g, '')
    .replace(/,?\s+(Inc\.|Co\.,?\s*Ltd\.|Ltd\.|K\.K\.)(?=\s*\(|$)/g, '')
    .trim();
export const personOf = (lang: Lang, x: { person_en: string; person_ja: string }) => (lang === 'ja' ? x.person_ja : x.person_en);

export const AS_OF = '2026-12-19';
export const REPO = 'https://github.com/kanywst/paypals-of-japan';
