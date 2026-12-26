import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { families, members, membersOf, shortName, familyById } from '../../lib/data';

export function getStaticPaths() {
  return [
    {params:{id:'site'},props:{name:'paypals-of-japan',detail:members.length+' founders · '+families.length+' former employers'}},
    ...families.map(f=>({params:{id:'families-'+f.id},props:{name:shortName('en',f),detail:membersOf(f.id).length+' founders · est. '+f.founded}})),
    ...members.map(m=>({params:{id:'people-'+m.id},props:{name:m.person_en,detail:m.origins.flatMap(o=>{
      const f=familyById.get(o.id);
      return f?[shortName('en',f)]:[];
    }).join(' / ')}})),
  ];
}
const logo = await readFile('public/logo.svg');
const escape = (s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export async function GET({params:{id},props:{name,detail}}:{params:{id:string};props:{name:string;detail:string}}) {
  const site = id === 'site';
  const size = (s:string,max:number)=>Math.min(max,Math.floor(1510/s.length));
  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#f7f5ef"/>
    <path d="M70 70H1130M70 550H1130" stroke="#20231f" stroke-width="4"/>
    <g font-family="sans-serif" fill="#20231f">
      ${site ? '' : '<text x="70" y="150" font-size="44" fill="#9e3e27">paypals-of-japan</text>'}
      <text x="70" y="335" font-weight="bold" font-size="${size(name,90)}">${escape(name)}</text>
      <text x="70" y="450" font-size="${site ? 30 : size(detail,46)}">${escape(detail)}</text>
    </g></svg>`;
  // People's cards carry no mark: a demon next to a real person's name reads as a judgement.
  const marks = id.startsWith('people-') ? [] : [site ? {left:710,top:100} : {left:950,top:84}];
  const mark = await sharp(logo).resize(site ? 430 : 180).png().toBuffer();
  const png = await sharp(Buffer.from(svg)).composite(marks.map(at=>({input:mark,...at}))).png().toBuffer();
  return new Response(new Uint8Array(png),{headers:{'Content-Type':'image/png'}});
}
