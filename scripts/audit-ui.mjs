import { chromium } from 'playwright';
import { mkdirSync,writeFileSync } from 'node:fs';
import sharp from 'sharp';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const base=process.env.B??'http://localhost:4323/paypals-of-japan';
const browser=await chromium.launch();
const report=[];
const dir='.cache/screens';
mkdirSync(dir,{recursive:true});
try {
for(const width of [1280,375]){
  const tiles=[];
  for(const lang of ['','ja/']){
    for(const route of ['','compare','lineage','timeline','roster','families/recruit','people/kensuke-furukawa','about']){
      const page=await browser.newPage({viewport:{width,height:800}});
      const id=[width,lang?'ja':'en',route.replace('/','-')||'home'].join('-');
      await page.addInitScript(()=>{
        window.metrics={cls:0};
        new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput) window.metrics.cls+=e.value}).observe({type:'layout-shift',buffered:true});
        new PerformanceObserver(list=>{window.metrics.lcp=list.getEntries().at(-1).startTime}).observe({type:'largest-contentful-paint',buffered:true});
      });
      const res=await page.goto(base+'/'+lang+(route?route+'/':''),{waitUntil:'load'});
      if(!res.ok()) throw Error(id+' '+res.status());
      await page.evaluate(()=>document.fonts.ready);
      const file=dir+'/'+id+'.png';
      await page.screenshot({path:file,fullPage:true});
      const tile=await sharp(await page.screenshot()).resize({height:180}).png().toBuffer();
      const w=Math.round(width*180/800);
      tiles.push({input:tile,left:tiles.length%4*w,top:Math.floor(tiles.length/4)*180});
      const metrics=await page.evaluate(()=>({...window.metrics,overflow:document.documentElement.scrollWidth-innerWidth,resources:performance.getEntriesByType('resource').length,bytes:performance.getEntriesByType('resource').reduce((sum,e)=>sum+e.transferSize,0)}));
      await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
      const issues=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary]));
      report.push({id,metrics,issues});
      writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));
      await page.close();
    }
  }
  await sharp({create:{width:Math.round(width*180/800)*4,height:720,channels:3,background:'white'}}).composite(tiles).png().toFile(dir+'/'+width+'.png');
}
} finally { await browser.close(); }
