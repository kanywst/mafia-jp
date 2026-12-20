import { members } from '../lib/data';
import { AS_OF } from '../i18n';

function quote(value: string | number | null) {
  const text = String(value ?? '').replaceAll('"', '""');
  return '"' + (/^\s*[=+@-]/.test(text) ? "'" : '') + text + '"';
}
export function GET() {
  const rows = members.flatMap(m => m.companies.map(c => [
    AS_OF, m.id, m.person_en, m.person_ja, m.origins.map(o => o.id).join('|'),
    c.name_en, c.name_ja, c.founded, c.category, c.status, c.url,
  ].map(quote).join(',')));
  return new Response('\uFEFFas_of,id,person_en,person_ja,origins,company_en,company_ja,founded,category,status,url\r\n' + rows.join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
