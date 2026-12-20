import {mkdirSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
import {families,members,companyId,logoOf} from '../src/lib/data.ts';

const ids=[...new Set([...families.map(f=>f.id),...members.flatMap(m=>m.companies.map(companyId))])].sort();
mkdirSync('.cache',{recursive:true});
const tiles=[];
const missing=[];
for(const id of ids){
  const file=logoOf(id);
  if(!file){missing.push(id);continue;}
  const i=tiles.length/2;
  const left=i%10*116,top=Math.floor(i/10)*64;
  const input=await sharp('public/logos/'+file).resize(65,42,{fit:'contain',background:'white'}).flatten({background:'white'}).png().toBuffer();
  tiles.push({input,left:left+25,top});
  tiles.push({input:Buffer.from(`<svg width="116" height="20" xmlns="http://www.w3.org/2000/svg"><text x="58" y="14" text-anchor="middle" font-size="10">${id.slice(0,19)}</text></svg>`),left,top:top+42});
}
writeFileSync('.cache/missing-logos.json',JSON.stringify(missing,null,2));
await sharp({create:{width:1160,height:Math.ceil(tiles.length/20)*64,channels:3,background:'white'}}).composite(tiles).png().toFile('.cache/logos.png');
console.log(ids.length,missing.length);
