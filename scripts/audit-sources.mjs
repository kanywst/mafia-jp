import {appendFileSync, mkdirSync, writeFileSync} from 'node:fs';
import members from '../src/data/members.json' with {type:'json'};
import families from '../src/data/families.json' with {type:'json'};

const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s、。・.,]/g,'');
// Published quotations sometimes join non-contiguous career lines.
function matches(text,quote) {
  if(text.includes(normalize(quote))) return 'matched';
  const parts = quote.split(/…+|\.{3,}|[（(]中略[）)]|\s+\/\s+/).map(normalize).filter(Boolean);
  if(parts.length<2) return 'review';
  let offset=0;
  for (const part of parts) {
    const start=text.indexOf(part,offset);
    if(start===-1 || (offset && start-offset>1500)) return 'review';
    offset=start+part.length;
  }
  return 'excerpts';
}
const entries = [...members, ...families].flatMap(row => row.sources.map(source => ({id:row.id, ...source})));
const urls = [...new Set(entries.map(e=>e.url))];
const pages = new Map();
const active = new Set();
async function worker(){
  while(urls.length){
    const i = urls.findIndex(u=>!active.has(new URL(u).hostname));
    if(i<0) return;
    const [url] = urls.splice(i,1);
    const host = new URL(url).hostname;
    active.add(host);
    try {
      const res = await fetch(url,{signal:AbortSignal.timeout(15000)});
      const html = res.ok && /html/i.test(res.headers.get('content-type')??'') ? await res.text() : '';
      const content = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
      pages.set(url,{status:res.status,text:normalize(content)});
      if (!html) await res.body?.cancel();
    } catch(error) {
      pages.set(url,{status:error.cause?.code??error.name,text:''});
    } finally {
      await new Promise(resolve=>setTimeout(resolve,400));
      active.delete(host);
    }
  }
}
await Promise.all(Array.from({length:6},worker));
const report = entries.map(({id,url,quote})=>{
  const {status,text} = pages.get(url);
  const result = status!==200?'unavailable':!quote?'link-only':!text?'manual':matches(text,quote);
  return {id,url,status,result};
});
mkdirSync('.cache',{recursive:true});
writeFileSync('.cache/sources.json',JSON.stringify(report,null,2));
for(const [key,rows] of Object.entries(Object.groupBy(report,r=>r.result))) console.log(key,rows.length);
const review = members.map(m=>{
  const sources=report.filter(r=>r.id===m.id);
  return {
    id:m.id, name:m.person_ja,
    employers:m.origins.map(o=>families.find(f=>f.id===o.id)?.name_ja??o.id),
    companies:m.companies.map(c=>c.name_ja),
    matched:sources.some(r=>['matched','excerpts'].includes(r.result)),
    sources
  };
});
writeFileSync('.cache/careers.json',JSON.stringify(review,null,2));
console.log('People with no quote match', review.filter(m=>!m.matched).length);
const pending = report.filter(r=>!['matched','excerpts','link-only'].includes(r.result));
for (const r of pending) console.log(r.id,r.result,r.status,r.url);
if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = pending.map(r=>[r.id,r.result,r.status,new URL(r.url).hostname].join(' | '));
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
    '## Sources requiring review', '', 'Record | Result | HTTP | Site', '---|---|---|---', ...rows, ''
  ].join('\n'));
}
if(report.some(r=>r.result==='unavailable')) process.exitCode=1;
