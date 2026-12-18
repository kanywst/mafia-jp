export type Lang = 'en' | 'ja';
// import.meta.env only exists under Vite; unit tests import this file directly
const BASE = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');

/** path is site-relative without the base, e.g. "families/recruit/" or "" */
export const href = (lang: Lang, path = '') => `${BASE}/${lang === 'ja' ? 'ja/' : ''}${path}`;

const dict = {
  site: { en: 'mafia-jp', ja: 'mafia-jp' },
  tagline: {
    en: 'Which Japanese internet companies produced which founders',
    ja: '日本のネット企業は、誰を世に送り出したか',
  },
  nav_ledger: { en: 'Ledger', ja: '台帳' },
  nav_lineage: { en: 'Lineage', ja: '系譜' },
  nav_timeline: { en: 'Timeline', ja: '年表' },
  nav_roster: { en: 'Roster', ja: '名簿' },
  nav_about: { en: 'Method', ja: '調べ方' },
  home_title: { en: 'The families of the Japanese internet', ja: '日本のインターネット一家' },
  home_deck: {
    en: 'PayPal had its mafia. Japan has Recruit, DeNA, CyberAgent and a dozen others, each with a line of former employees who went on to found companies of their own. This ledger counts them, and every name in it links to the page that says so.',
    ja: 'PayPal に「マフィア」がいたように、日本にもリクルート、DeNA、サイバーエージェントなどの一家がある。その会社を出て自分の会社を作った人たちを数えたのがこの台帳。載っている名前には、すべてその根拠になったページを付けている。',
  },
  exhibit_ledger: { en: 'Exhibit 1. Families by founders produced', ja: '証拠第1号　一家ごとの輩出数' },
  sort_founders: { en: 'Founders', ja: '輩出した創業者' },
  sort_listed: { en: 'Listed companies', ja: '上場した会社' },
  col_chart: { en: 'Chart', ja: '図' },
  col_family: { en: 'Family', ja: '一家' },
  col_founded: { en: 'Since', ja: '設立' },
  col_tally: { en: 'Tally', ja: '集計' },
  col_founders: { en: 'Founders', ja: '創業者' },
  col_listed: { en: 'Listed', ja: '上場' },
  col_acquired: { en: 'Acquired', ja: '買収' },
  tally_key: {
    en: 'One mark per founder. Red marks are founders with a listed company.',
    ja: '1本が創業者1人。赤は上場企業を作った人。',
  },
  exhibit_cross: { en: 'Exhibit 2. Shared members', ja: '証拠第2号　掛け持ちの構成員' },
  cross_deck: {
    en: 'Founders who passed through more than one family. Each line is one person.',
    ja: '二つ以上の一家を渡り歩いた創業者。線1本が1人。',
  },
  chart_of: { en: 'Chart', ja: '図' },
  family_suffix: { en: 'family', ja: '一家' },
  founded_by: { en: 'Founded', ja: '設立' },
  by: { en: 'by', ja: '創業者' },
  members_n: { en: 'founders on file', ja: '人の創業者を収録' },
  key_title: { en: 'Key to outcome', ja: '結末の凡例' },
  listed: { en: 'Listed', ja: '上場' },
  acquired: { en: 'Acquired', ja: '買収' },
  private: { en: 'Private', ja: '非上場' },
  closed: { en: 'Closed', ja: '解散' },
  also_in: { en: 'Also in', ja: '他の一家' },
  period: { en: 'At the family', ja: '在籍' },
  founded: { en: 'Founded', ja: '創業' },
  role: { en: 'Role', ja: '役職' },
  file_no: { en: 'File no.', ja: '整理番号' },
  name: { en: 'Name', ja: '氏名' },
  origins: { en: 'Came from', ja: '出身' },
  companies: { en: 'Founded companies', ja: '作った会社' },
  exhibits: { en: 'Exhibits', ja: '証拠' },
  exhibits_deck: {
    en: 'Each statement on this card comes from one of these pages. The quoted line is the one that names the family.',
    ja: 'このカードの記載は以下のページに基づく。引用は出身企業を明記している箇所。',
  },
  confidence_high: { en: 'First-party or interview source', ja: '本人・会社の一次情報' },
  confidence_medium: { en: 'Reported by the press', ja: '報道による' },
  verified: { en: 'Checked', ja: '確認' },
  related: { en: 'Same family', ja: '同じ一家' },
  second_gen: { en: 'Now a family of its own', ja: '自らも一家に' },
  timeline_title: { en: 'Timeline', ja: '年表' },
  timeline_deck: {
    en: 'Each row is a family. A plate on the row marks the year one of its alumni founded a company. Plates further right are newer.',
    ja: '1行が1つの一家。行の上の札は、その一家の出身者が会社を作った年。右に行くほど新しい。',
  },
  timeline_by_year: { en: 'Year by year', ja: '年ごと' },
  family_born: { en: 'family founded', ja: '一家の設立' },
  roster_title: { en: 'Roster', ja: '名簿' },
  roster_deck: { en: 'Everyone on file, with the company they founded.', ja: '収録した全員と、作った会社。' },
  filter: { en: 'Filter by name or company', ja: '名前・会社名で絞り込む' },
  no_match: { en: 'Nobody on file matches that. Try a company name or a family.', ja: '該当する人はいない。会社名や一家名でも探せる。' },
  about_title: { en: 'How this was compiled', ja: 'この台帳の調べ方' },
  lang_other: { en: '日本語', ja: 'English' },
  footer_note: {
    en: 'The chart format borrows from the 1963 Senate hearing exhibits. The people here are entrepreneurs, not criminals.',
    ja: '図の体裁は1963年の米上院公聴会の資料を借りたもの。載っているのは起業家で、犯罪者ではない。',
  },
  correction: { en: 'Report a correction', ja: '訂正を報告' },
  see_family: { en: 'Open chart', ja: '図を開く' },
  as_of: { en: 'As of', ja: '時点' },
  founders_word: { en: 'founders', ja: '人' },
  view_card: { en: 'Open file', ja: 'ファイルを開く' },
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
export const REPO = 'https://github.com/kanywst/mafia-jp';
