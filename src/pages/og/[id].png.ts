import sharp from 'sharp';
import { families, members, membersOf, shortName, familyById } from '../../lib/data';

export function getStaticPaths() {
  return [
    ...families.map(f=>({params:{id:'families-'+f.id},props:{name:shortName('en',f),detail:membersOf(f.id).length+' founders · est. '+f.founded}})),
    ...members.map(m=>({params:{id:'people-'+m.id},props:{name:m.person_en,detail:m.origins.flatMap(o=>{
      const f=familyById.get(o.id);
      return f?[shortName('en',f)]:[];
    }).join(' / ')}})),
  ];
}
const escape = (s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export async function GET({props:{name,detail}}:{props:{name:string;detail:string}}) {
  const size = (s:string,max:number)=>Math.min(max,Math.floor(1510/s.length));
  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#f7f5ef"/>
    <path d="M70 70H1130M70 550H1130" stroke="#20231f" stroke-width="4"/>
    <g font-family="sans-serif" fill="#20231f">
      <text x="70" y="150" font-size="44" fill="#9e3e27">mafia-jp</text>
      <text x="70" y="335" font-weight="bold" font-size="${size(name,90)}">${escape(name)}</text>
      <text x="70" y="450" font-size="${size(detail,46)}">${escape(detail)}</text>
    </g></svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png),{headers:{'Content-Type':'image/png'}});
}
