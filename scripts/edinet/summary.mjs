import { appendFileSync } from 'node:fs';
import candidates from '../../data/edinet/candidates.json' with { type: 'json' };
import members from '../../src/data/members.json' with { type: 'json' };

const key = s => s.normalize('NFKC').replace(/\s/g, '');
const names = new Set(members.map(m=>key(m.person_ja)));
const rows = candidates.filter(c=>c.before.length && !names.has(key(c.name)));
const clean = s => s.replace(/[|<>\r\n]/g,' ');
const report = [
  '## Filing candidates for editorial review', '',
  'Officer | Filer | Earlier employers | Document', '---|---|---|---',
  ...rows.map(c=>[c.name,c.filer,c.before.map(b=>b.org).join(', '),c.docID].map(clean).join(' | ')), ''
].join('\n');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,report);
else console.log(report);
