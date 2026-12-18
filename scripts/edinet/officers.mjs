// Parses the 「役員の状況」 text block of an annual securities report (有価証券報告書)
// and finds officers whose career history says they founded the filing company,
// together with the employers they joined before that.

const FW = '０１２３４５６７８９';
export const halfWidth = (s) => s.replace(/[０-９]/g, (d) => String(FW.indexOf(d))).replace(/\u3000/g, ' ');

const decode = (s) =>
  s
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

const text = (html) =>
  halfWidth(decode(html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '')))
    .replace(/[ \t]+/g, ' ')
    .trim();

const YM = /(\d{4})\s*年\s*(\d{1,2})\s*月/g;

/** Split a 略歴 cell into dated entries: [{ year, month, text }] */
export function careerEntries(cell) {
  const s = cell.replace(/\n/g, ' ');
  const marks = [...s.matchAll(YM)];
  return marks.map((m, i) => ({
    year: Number(m[1]),
    month: Number(m[2]),
    text: s.slice(m.index + m[0].length, i + 1 < marks.length ? marks[i + 1].index : undefined).trim(),
  }));
}

// "当社設立", "当社を設立", "当社創業", "株式会社○○(現当社)設立", "当社の前身…を設立"
const FOUNDED = /(当社|現当社|当社の前身)[^。]{0,30}?(設立|創業|創立)|(設立|創業)[^。]{0,10}(現当社|当社)/;
const JOINED = /(入社|入行|入所|入庫|入省|入庁|入団)/;

/** The organisation named in an entry such as "株式会社リクルート入社" */
export const orgOf = (entry) => {
  const m = entry.match(/^(.*?)(入社|入行|入所|入庫|入省|入庁|入団)/);
  if (!m) return null;
  return m[1]
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/^(株式会社|有限会社|合同会社)|(株式会社|有限会社|合同会社)$/g, '')
    .replace(/^\s*[,、]\s*/, '')
    .trim();
};

/**
 * @param {string} html the InformationAboutOfficersTextBlock contents
 * @returns {{ name: string, founded: {year:number, month:number, text:string}, before: {year:number, month:number, org:string, text:string}[], lines: string[] }[]}
 */
export function foundersIn(html) {
  const out = [];
  for (const tr of html.split(/<tr[\s>]/i).slice(1)) {
    const cells = tr.split(/<td[\s>]/i).slice(1).map((c) => text(c.replace(/^[^>]*>/, '')));
    if (cells.length < 3) continue;
    const careerIdx = cells.reduce((best, c, i) => ((c.match(YM)?.length ?? 0) > (cells[best].match(YM)?.length ?? 0) ? i : best), 0);
    const career = careerEntries(cells[careerIdx]);
    const f = career.findIndex((e) => FOUNDED.test(e.text));
    if (f < 0) continue;
    // name: the cell right before the birth date ("1970年1月1日生" / "1970年1月1日"), else the second cell
    const birth = cells.findIndex((c, i) => i !== careerIdx && /^\d{4}\s*年\s*\d{1,2}\s*月\s*\d{1,2}\s*日/.test(c));
    const name = (birth > 0 ? cells[birth - 1] : cells[1]).replace(/\s+/g, ' ').replace(/\(注.*$/, '').trim();
    const before = career
      .slice(0, f)
      .filter((e) => JOINED.test(e.text))
      .map((e) => ({ ...e, org: orgOf(e.text) }))
      .filter((e) => e.org);
    out.push({ name, founded: career[f], before, lines: career.slice(0, f + 1).map((e) => `${e.year}年${e.month}月 ${e.text}`) });
  }
  return out;
}
