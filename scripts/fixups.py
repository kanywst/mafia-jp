# Post-merge corrections for scripts/merge-raw.mjs output. Idempotent; run from the repo root.
# post-merge corrections, re-run after every merge
import json
fp='src/data/families.json'; mp='src/data/members.json'
fam=json.load(open(fp)); mem=json.load(open(mp))
for f in fam:
    if f['id']=='google-japan' and not f['sources']:
        f["sources"]=[{"url":"https://www.watch.impress.co.jp/docs/news/1348570.html","title":"Google日本法人が20周年。進化を続ける検索・マップ (Impress Watch)"}]; f["founded"]=2001
for f in fam:
    if f['id']=='mckinsey-japan':
        f['founded']=1971
        f['name_en']='McKinsey Japan'; f['name_ja']='マッキンゼー日本支社'
        if not any(x["url"]=="https://landsknecht.jp/firm/mckinsey/" for x in f["sources"]): f["sources"].append({"url":"https://landsknecht.jp/firm/mckinsey/","title":"マッキンゼーの会社概要・沿革 (Landsknecht)"})
    if f['id']=='yahoo-japan':
        f['founder_en']='SoftBank and Yahoo! Inc.'; f['founder_ja']='ソフトバンクと米Yahoo!'
    if f['id']=='google-japan':
        f['founder_en']=None; f['founder_ja']=None
    if f['id']=='zynga-japan' and not f.get('url'): f['url']='https://www.zynga.com/'
    if f['id']=='hangame-communications' and not f.get('url'): f['url']='https://www.navercorp.com/'
# CLSA: founding year unknown and only a secondary profile; not worth a chart of its own
for m in mem:
    m['origins']=[o for o in m['origins'] if o['id']!='clsa-capital-partners']
fam=[f for f in fam if f['id']!='clsa-capital-partners']
# a family nobody on file came from has nothing to chart
used={o['id'] for m in mem for o in m['origins']}
fam=[f for f in fam if f['id'] in used]
for m in mem:
    for c in m['companies']:
        if c['status'].startswith('subsidiary of Visional'):
            c['name_en']='Visional (BizReach)'; c['name_ja']='ビジョナル (ビズリーチ)'
            c['status']='listed: TSE Prime 4194'

# round 3: official pages for origins whose records cited Wikipedia only
OFFICIAL={
 'sega':('https://www.sega.co.jp/company/history/','沿革 (セガ)'),
 'square':('https://www.hd.square-enix.com/jpn/company/history.html','沿革 (スクウェア・エニックス・ホールディングス)'),
 'enix':('https://www.hd.square-enix.com/jpn/company/history.html','沿革 (スクウェア・エニックス・ホールディングス)'),
 'namco':('https://www.bandainamco.co.jp/about/history/index.html','歴史 (バンダイナムコホールディングス)'),
 'konami':('https://www.konami.com/corporate/ja/history/','会社沿革 (コナミグループ)'),
 'goldman-sachs-japan':('https://www.goldmansachs.com/japan/','日本のゴールドマン・サックス'),
 'capcom':('https://www.capcom.co.jp/','CAPCOM official site'),
 'bcg-japan':('https://www.bcg.com/ja-jp/offices/tokyo/default','BCG 東京オフィス'),
}
for f in fam:
    if f['id'] in OFFICIAL:
        u,t=OFFICIAL[f['id']]
        if not any(x['url']==u for x in f['sources']): f['sources'].insert(0,{'url':u,'title':t})
    if f['id']=='ascii' and not f.get('url'): f['url']='https://ascii.jp/'
STATUS={
 'active':'private',
 'not verified':'private',
 '30min. business sold to IID, Inc. in 2014':'private (its 30min. business was sold to IID, Inc. in 2014)',
 'taken private (Carlyle tender offer, delisted 2023)':'delisted: taken private after a Carlyle tender offer (2023)',
 'sold 2019 (as Xevo)':'acquired 2019 (as Xevo)',
 'subsidiary of IG Port (TSE Standard 3791)':'acquired: subsidiary of IG Port (TSE Standard 3791)',
}
for m in mem:
    for c in m['companies']:
        c['status']=STATUS.get(c['status'],c['status'])
        if c['name_en'].startswith('SmartNews') and not c['status'].startswith('listed'): c['status']='listed: TSE Growth 676A'
for f in fam:
    if f['id']=='smartnews': f['status']='listed: TSE Growth 676A'
json.dump(fam,open(fp,'w'),ensure_ascii=False,indent=2); open(fp,'a').write('\n')
json.dump(mem,open(mp,'w'),ensure_ascii=False,indent=2); open(mp,'a').write('\n')
