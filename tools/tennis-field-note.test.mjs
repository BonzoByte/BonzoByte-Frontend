import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {next,rewrite} from '@vercel/functions';
import {createBetaProxy} from '../server/beta-proxy.mjs';
import {sasaPath} from '../server/archive-sasa.mjs';
import {ancicPath,ancicTitle} from '../server/archive-ancic.mjs';
import {ferreroPath,ferreroTitle} from '../server/archive-ferrero.mjs';
import {goranPath,goranTitle} from '../server/archive-goran.mjs';
import {rainPath,rainTitle} from '../server/archive-tri-poena.mjs';
import {gerryPath,gerryTitle} from '../server/archive-gerry.mjs';
import {karlovic} from '../server/archive-karlovic.mjs';
import {snails} from '../server/archive-karlovic-hewitt.mjs';
import {searchPages} from '../server/public-search-pages.mjs';
const origin='https://bonzobyte.com';
const go=(path,mode='public',method='GET')=>createBetaProxy({settings:{APP_STAGE:'beta',BETA_PUBLIC_ORIGIN:origin,BETA_BACKEND_ORIGIN:'https://backend.invalid',SITE_ACCESS_MODE:mode},next,rewrite})(new Request(origin+path,{method}));
test('the homepage, article and daily desk are indexable; no client execution needed',async()=>{
 const r=await go('/tennis-stats');assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
 const body=await r.text();assert.ok(body.includes('rel="canonical" href="'+origin+'/tennis-stats"'));assert.ok(body.includes('https://bonzobyte.com/matches/id/1937042'));assert.match(body,/Yusuke Takahashi/);assert.doesNotMatch(body,/noindex|127\.0\.0\.1|<script/i);
 const config=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url)));
 const rule=config.headers.find(r=>r.headers.some(h=>h.key.toLowerCase()==='x-robots-tag'));
 const noindex=new RegExp('^'+rule.source+'$');assert.equal(noindex.test('/tennis-stats'),false);
 assert.equal(noindex.test('/tennis-today'),false);assert.equal(noindex.test('/tennis-today-any'),true);
 assert.equal((await go('/tennis-today/')).headers.get('location'),'/tennis-today');assert.equal((await go('/tennis-today','invited')).status,303);
 assert.equal(noindex.test('/'),false);
 for(const p of [...searchPages.keys(),sasaPath,ancicPath,ferreroPath,goranPath,rainPath,gerryPath]) assert.equal(noindex.test(p),false,p);
 for(const p of ['/robots.txt','/sitemap.xml','/matches/','/matches/id/9999','/matches/123','/players/matches/42','/tournaments/matches/7','/tennis-stats/']){
   assert.equal(noindex.test(p),false,p);
   for(const method of ['GET','HEAD']){
     const r=await go(p,'public',method);
     assert.doesNotMatch(r.headers.get('x-robots-tag')??'',/noindex|nofollow/,p);
     assert.match((await go(p,'invited',method)).headers.get('x-robots-tag'),/noindex/,p);
   }
 }
 for(const p of ['/index.html','/matches/id/0','/matches/id/2/extra','/players/matches/001','/tournaments/matches/abc','/robotsXtxt','/sitemap.xml.bak','/my-profile','/api/archives/status','/tennis-stats-any','/tennis-stats/note','/players-extra','/competition/profiles/111','/search-entries/matches.html','/search-entries/archive-match.html']){assert.ok(noindex.test(p));assert.match((await go(p)).headers.get('x-robots-tag'),/noindex/);}
 assert.equal((await go('/tennis-stats/')).headers.get('location'),'/tennis-stats');
 assert.equal(await (await go('/tennis-stats','public','HEAD')).text(),'');
 assert.equal((await go('/tennis-stats','invited')).status,303);assert.equal((await go('/tennis-stats','public','POST')).status,403);
});
test('guests can find the Croatian story from home and reach the comparison; private mode is unchanged',async()=>{
 for(const [lang,cup,opponent,link] of [['hr','Davis Cupu 1994.','Norveške','Istraži arhivu igrača'],['en','1994 Davis Cup','Norway','Explore the player archive']]){
   const home=await (await go('/?lang='+lang)).text();
   const section=home.match(/<section[^>]*aria-labelledby="archive-stories"[^>]*>([\s\S]*?)<\/section>/)?.[1];
   assert.ok(section);
   for(const expected of ['Saša Hiršzon',cup,opponent,'<a href="/players">'+link+'</a>'])assert.ok(section.includes(expected),lang+': '+expected);
 }
 const r=await go(sasaPath); assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
 const html=await r.text();for(const s of ['lang="hr"','15:13','href="/players/compare"'])assert.ok(html.includes(s));
 assert.equal((await go(sasaPath,'invited')).status,303);assert.equal((await go(sasaPath+'/')).headers.get('location'),sasaPath);
});
test('robots advertises the sitemap containing canonical public browsing and editorial pages only',async()=>{
 assert.ok((await (await go('/robots.txt')).text()).includes('Sitemap: '+origin+'/sitemap.xml'));
 assert.doesNotMatch(await (await go('/robots.txt','invited')).text(),/Sitemap/);
 const r=await go('/sitemap.xml');assert.match(r.headers.get('content-type'),/xml/);
 assert.deepEqual([...((await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g))].map(m=>m[1]),['/?lang=en','/?lang=hr','/tennis-stats','/tennis-today',sasaPath,ancicPath,ferreroPath,goranPath,rainPath,gerryPath,karlovic.hr.path,karlovic.en.path,snails.hr.path,snails.en.path,...searchPages.keys()].map(p=>origin+p));
 assert.equal((await go('/sitemap.xml','invited')).status,303);
});
test('all archive links use the homepage language and mark Croatian destinations in English only',async()=>{
 const titles=[
   [sasaPath,'Kad je bilo 2:2, igrao je Saša','At 2–2, Saša played the decider'],
   [ancicPath,ancicTitle,'Mario Ančić on grass: fifth before Wimbledon'],
   [ferreroPath,ferreroTitle,'Juan Carlos Ferrero and the five matches in Cheon-Ju'],
   [goranPath,goranTitle,'Goran Ivanišević: a Wimbledon wild card, sixth on grass'],
   [rainPath,rainTitle,'Three more points until the rain'],
   [gerryPath,gerryTitle,'Gerry, I have no more rackets left.'],
 ];
 for(const lang of ['hr','en']){
   const home=await (await go('/?lang='+lang)).text();
   const links=[...home.matchAll(/<a href="([^"]+)" hreflang="hr" lang="(hr|en)">([^<]+)<\/a>([^<\n]*)/g)].filter(m=>titles.some(([path])=>path===m[1]));
   assert.deepEqual(links.map(m=>m.slice(1)),titles.map(([path,hr,en])=>[path,lang,lang==='hr'?hr:en,lang==='hr'?'':' · In Croatian']));
 }
});
test('the public Croatian Ančić story explains the historical ranking and its limits',async()=>{
 const r=await go(ancicPath);assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
 const html=await r.text();for(const s of ['lang="hr"','rel="canonical" href="'+origin+ancicPath+'"','Pete Sampras','Lleyton Hewitt','Goran Ivanišević','Nicolas Escudé','35,11','48.</strong>','51.</strong>','13:11','57. zabilježeni','52 tjedna','ATP ljestvica'])assert.ok(html.includes(s),s);
 assert.equal((await go(ancicPath+'/')).headers.get('location'),ancicPath);assert.equal(await (await go(ancicPath,'public','HEAD')).text(),'');assert.equal((await go(ancicPath,'invited')).status,303);
});
test('guests can read the entire end-of-day Ferrero ranking and the small-sample explanation',async()=>{
 const r=await go(ferreroPath);assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
 const h=await r.text();assert.doesNotMatch(h,/<script/i);
 for(const s of ['lang="hr"','rel="canonical" href="'+origin+ferreroPath+'"','8. lipnja 2003.','6:1, 6:3, 6:2','0,42 TS boda','barem deset','52 tjedna','ATP ljestvica'])assert.ok(h.includes(s),s);
 const actual=[...h.matchAll(/<tr><td>(\d+)\.<\/td><th scope="row">([^<]+)<\/th><td>([\d,]+)<\/td><td>(\d+)<\/td><\/tr>/g)].map(m=>m.slice(1).join('|'));
 assert.deepEqual(actual,['1|Juan Carlos Ferrero|37,16|146','2|Lee Chang-hoon|36,74|5','3|Kim Young-jun|36,66|7','4|Carlos Moyá|36,02|277','5|Gustavo Kuerten|35,79|182','6|Guillermo Coria|35,69|139','7|Chung Hee-seok|35,46|6','8|Andy Roddick|35,22|47','9|Michael Kosta|35,06|3','10|Gastón Gaudio|34,84|201']);
 assert.equal((await go(ferreroPath+'/')).headers.get('location'),ferreroPath);assert.equal(await (await go(ferreroPath,'public','HEAD')).text(),'');assert.equal((await go(ferreroPath,'invited')).status,303);
});
test('the fourth story distinguishes the verified grass snapshots from the unrated final',async()=>{
 const r=await go(goranPath);assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
 const h=await r.text();assert.doesNotMatch(h,/<script/i);
 for(const s of ['lang="hr"','rel="canonical" href="'+origin+goranPath+'"','24. lipnja 2001.','9. srpnja 2001.','6:3, 3:6, 6:3, 2:6, 9:7','finale nije promijenilo TS','52 tjedna'])assert.ok(h.includes(s),s);
 const ranks=[...h.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map(t=>[...t[1].matchAll(/<tr><td>(\d+)\.<\/td><th scope="row">([^<]+)<\/th><td>([\d,]+)<\/td><\/tr>/g)].map(m=>m.slice(1).join('|')));
 assert.deepEqual(ranks,[['1|Pete Sampras|39,32','2|Lleyton Hewitt|37,24','3|Mark Philippoussis|34,80','4|Todd Martin|34,73','5|Taylor Dent|34,72','6|Goran Ivanišević|34,67'],['1|Pete Sampras|38,87','2|Lleyton Hewitt|37,08','3|Goran Ivanišević|35,16']]);
 assert.equal((await go(goranPath+'/')).headers.get('location'),goranPath);assert.equal(await (await go(goranPath,'public','HEAD')).text(),'');assert.equal((await go(goranPath,'invited')).status,303);
});
test('the fifth story is linked from the archive and has the corrected copy and share metadata',async()=>{
 const r=await go(rainPath);assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
 const h=await r.text();for(const s of ['<h1>'+rainTitle+'</h1>','Publika nije znala za vrat','Odigrao je još tri poena.','rel="canonical" href="'+origin+rainPath+'"','property="og:url" content="'+origin+rainPath+'"']) assert.ok(h.includes(s),s);
 assert.equal((await go(rainPath,'invited')).status,303);
});
test('Brighton story is publicly shareable, explains the penalty and gives Goran the last word',async()=>{
 const r=await go(gerryPath);assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
 const h=await r.text(); for(const s of ['<h1>'+gerryTitle+'</h1>', 'property="og:url" content="'+origin+gerryPath+'"','Lee već imao break-loptu','zamjena neće stići na vrijeme','<i>Ret.</i>'])assert.ok(h.includes(s),s);
 assert.match(h,/nikad nije osvojio Wimbledon, ali je razbio sve svoje rekete.”<\/p>\s*<\/article>/);
 assert.equal((await go(gerryPath,'invited')).status,303);
 assert.equal((await go(gerryPath+'/')).headers.get('location'),gerryPath);
});
test('the Wimbledon fan story is discoverable in both languages and uses pre-match grass ratings',async()=>{
 const pattern=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url))).headers.find(r=>r.source.includes('gerry-nemam')).source;
 for(const [lang,c] of Object.entries(snails)){
   const alt=lang==='hr'?'en':'hr', other=snails[alt];
   const home=await (await go('/?lang='+lang)).text();
   assert.ok(home.includes('<a href="'+c.path+'" hreflang="'+lang+'" lang="'+lang+'">'+c.title+'</a>'));
   const r=await go(c.path); assert.equal(r.status,200); assert.equal(r.headers.get('x-robots-tag'),'index, follow');
   assert.equal(new RegExp('^'+pattern+'$').test(c.path),false);
   const body=await r.text();
   for(const expected of ['<html lang="'+lang+'">','<h1>'+c.title+'</h1>','rel="canonical" href="'+origin+c.path+'"',
     'property="og:url" content="'+origin+c.path+'"','hreflang="'+alt+'" href="'+origin+other.path+'"','href="'+other.path+'"',
     'href="/matches/id/143301"','href="'+karlovic[lang].path+'"',...(lang==='hr'?['37,36 TS','30,10 TS','7,26 bodova','1:6, 7:6 (7:5), 6:3, 6:4','ne prognoza objavljena 2003.']:['37.36 TS','30.10 TS','7.26-point','1–6, 7–6 (7–5), 6–3, 6–4','not a forecast issued in 2003.'])])assert.ok(body.includes(expected),expected);
   assert.equal((await go(c.path,'invited')).status,303);
 }
});
test('both language editions of the Karlović story have an index entry, self-canonical, share tags and a reciprocal language link',async()=>{
 const pattern=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url))).headers.find(r=>r.source.includes('gerry-nemam')).source;
 for(const [lang,c] of Object.entries(karlovic)){
   const alt=lang==='hr'?'en':'hr',other=karlovic[alt];
   assert.equal(new RegExp('^'+pattern+'$').test(c.path),false);
   assert.equal(new RegExp('^'+pattern+'$').test(c.path+'-other'),true);
   const home=await (await go('/?lang='+lang)).text();
   assert.ok(home.includes('<a href="'+c.path+'" hreflang="'+lang+'" lang="'+lang+'">'+c.title+'</a>\n'));
   const r=await go(c.path);assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'index, follow');
   const h=await r.text();
   for(const s of ['<html lang="'+lang+'">','<h1>'+c.title+'</h1>','rel="canonical" href="'+origin+c.path+'"',
     'property="og:url" content="'+origin+c.path+'"','property="og:title" content="'+c.title+'"','rel="alternate" hreflang="'+alt+'" href="'+origin+other.path+'"','<a href="'+other.path+'" hreflang="'+alt+'"','42','John Isner','Newport','Los Cabos','2021'])assert.ok(h.includes(s),s);
   assert.equal((await go(c.path,'invited')).status,303);
 }
});
