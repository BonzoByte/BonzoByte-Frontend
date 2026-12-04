// node tools/tournament-peak-match-browser.mjs [--fixture [built-browser-directory] | --live [origin]]
// Fixture mode serves real compiled Angular assets inside Chromium; never contacts a server.
// Live mode uses the site's actual index, canonical match links and details; never substitutes fixtures.
import assert from 'node:assert/strict';
import {existsSync, statSync} from 'node:fs';
import path from 'node:path';
import {homedir} from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync, brotliDecompressSync} from 'node:zlib';

const [mode='--fixture', arg, ...extra]=process.argv.slice(2);
assert.ok(['--fixture','--live'].includes(mode) && !extra.length,'Expected --fixture [dist] or --live [origin]');
const live=mode==='--live';
const origin=live ? new URL(arg||'https://bonzobyte.com').origin : 'http://localhost';
const dist=path.resolve(!live&&arg || fileURLToPath(new URL('../dist/frontend/browser/',import.meta.url)));
if(!live) assert.ok(existsSync(path.join(dist,'index.html')),'Pass the frontend worker’s built browser directory to --fixture');
const require=createRequire(import.meta.url);
const bundled=path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium,expect}=require(createRequire(require.resolve(process.env.PLAYWRIGHT_MODULE||(existsSync(bundled)?bundled:'playwright'))).resolve('playwright/test'));
const chrome=process.env.CHROME_PATH||[process.env.ProgramFiles,process.env['ProgramFiles(x86)']].filter(Boolean)
  .map(dir=>path.join(dir,'Google/Chrome/Application/chrome.exe')).find(existsSync);

// Fixed public oracles, not values learned from the UI under test. Player order can be localized.
const rows=[
  {id:248367,date:'2026-11-30',place:'Angers',tour:'WTA',peak:32.64309912440641,display:'32.64',
    mid:1942192,tp:827573878,day:'2026-12-02',names:['Kartal Sonay','Minnen Greetje'],players:[690161,577242]},
  {id:238375,date:'2026-04-21',place:'Angers',tour:'ATP',peak:24.502264113761363,display:'24.50',
    mid:1848493,tp:827145424,day:'2026-04-21',names:['Blancaneaux Geoffrey','Malige Mae'],players:[590027,762327]},
  {id:83494,date:'2003-01-14',place:'Angers',tour:'ATP',peak:30.23418637085837,display:'30.23',
    mid:117110,tp:822252043,day:'2003-01-17',names:['Pujo Xavier','Viloca-Puig Juan-Albert'],players:[444677,432161]},
  {id:242428,date:'2026-07-19',place:'Saskatoon',tour:'WTA',peak:null,display:'—'}
];
const noWitness={id:900001,date:'2000-01-02',place:'QA legacy',tour:'ATP',peak:9.25,display:'9.25'};
const fixtureRows=[...rows,noWitness].map(r=>({
  tournamentEventTPId:r.id,tournamentEventName:r.place,tournamentEventDate:r.date,tournamentTypeName:r.tour,
  countryISO3:r.place==='Saskatoon'?'CAN':'FRA',countryISO2:r.place==='Saskatoon'?'CA':'FR',surfaceName:'Hard',
  strengthMeanTS:25,averageMatchStrength:25,peakMatchStrength:r.peak,
  ...(r===noWitness ? {} : {peakMatch:r.mid?{matchId:r.mid,player1Name:r.names[0],player2Name:r.names[1]}:null})
}));
const packed=value=>brotliCompressSync(Buffer.from(JSON.stringify(value)));
const unpack=body=>{try{return JSON.parse(body.toString('utf8'));}catch{return JSON.parse(brotliDecompressSync(body).toString('utf8'));}};
const words=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const hasName=(s,name)=>{const actual=words(s);return words(name).every(word=>actual.includes(word));};
const sameName=(a,b)=>typeof a==='string' && words(a).sort().join(' ')===words(b).sort().join(' ');
const isoToGB=d=>d.split('-').reverse().join('/');
const isIndex=url=>new URL(url).pathname.startsWith('/api/archives/tournaments/index/');
const browser=await chromium.launch({executablePath:chrome,headless:true});
function summary(r){return {matchId:r.mid,matchTPId:r.tp,tournamentEventTPId:r.id,tournamentEventName:r.place,
  dateTime:r.day+'T12:00:00',isFinished:true,tournamentTypeName:r.tour,player1TPId:r.players[0],
  player2TPId:r.players[1],player1Name:r.names[0],player2Name:r.names[1]};}
function detail(r){
  const player=i=>({p01:r.players[i],p02:r.names[i]});
  return {m001:r.tp,m002:r.id,m003:summary(r).dateTime,m004:r.players[0],m005:r.players[1],m656:true,
    q:{MatchId:r.mid},p1:player(0),p2:player(1),t:{t01:r.id,t02:r.place,t13:r.tour},n:null,o:[]};
}
async function routeRequest(route){
  const req=route.request(),u=new URL(req.url()),p=u.pathname;
  if(!['GET','HEAD','OPTIONS'].includes(req.method()))return route.abort(); // guest QA, no writes/telemetry
  if(live)return route.continue();
  if(u.origin!==origin)return route.abort();
  if(p==='/api/archives/tournaments/manifest')return route.fulfill({json:{tournaments:{url:'fixture.br',version:'fixture'}}});
  if(p==='/api/archives/tournaments/index/fixture.br')return route.fulfill({body:packed(fixtureRows)});
  for(const r of rows.filter(r=>r.mid)){
    if(p==='/api/match-links/'+r.mid)return route.fulfill({json:{match:summary(r)}});
    if(p==='/api/archives/match-details/'+r.tp)return route.fulfill({body:packed(detail(r))});
  }
  if(p.startsWith('/api/archives/daily/'))return route.fulfill({body:packed([])});
  if(p.startsWith('/api/'))return route.fulfill({status:404,json:{code:'NOT_IN_QA_FIXTURE'}});
  const file=path.resolve(dist,'.'+(p==='/tournaments'||/^\/matches\/id\/\d+$/.test(p)?'/index.html':decodeURIComponent(p)));
  if(!file.startsWith(dist+path.sep)||!statSync(file,{throwIfNoEntry:false})?.isFile())return route.fulfill({status:404});
  return route.fulfill({path:file});
}
async function run(mobile){
  const context=await browser.newContext({locale:'en-GB',timezoneId:'Europe/Zagreb',viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    await context.addInitScript(()=>{localStorage.setItem('bonzobyte.ui.language.v1','en');});
    await context.route('**/*',routeRequest);
    const page=await context.newPage(), addresses=[],errors=[],checked=[];
    page.on('framenavigated',frame=>{if(frame===page.mainFrame())addresses.push(frame.url());});
    page.on('pageerror',err=>errors.push(err.message));
    const timeout=live?45000:10000;
    page.setDefaultTimeout(timeout); const verify=expect.configure({timeout});
    const reject=page.getByRole('button',{name:/reject all optional/i});
    await page.addLocatorHandler(reject,()=>reject.click(),{times:1});
    const [indexRes]=await Promise.all([page.waitForResponse(r=>isIndex(r.url())&&r.ok()),page.goto(origin+'/tournaments',{waitUntil:'domcontentloaded'})]);
    const index=unpack(await indexRes.body());
    const search=page.locator('.topbar-search'),table=page.locator('.tournaments-directory-table');
    await verify(page.locator('html')).toHaveAttribute('lang',/^en(?:-GB)?$/i);
    await verify(table.getByRole('columnheader',{name:/Peak Strength/i})).toBeVisible();
    for(const r of mobile?[rows[0],rows[3]]:[...rows,...(live?[]:[noWitness])]){
      const actual=index.filter(x=>x.tournamentEventTPId===r.id);
      assert.equal(actual.length,1,'Missing/duplicate edition '+r.id);
      const [a]=actual;
      assert.equal(a.tournamentEventDate.slice(0,10),r.date);assert.equal(a.tournamentEventName.trim(),r.place);
      assert.equal(a.peakMatchStrength,r.peak,'Unexpected archive peak for '+r.id);
      if(r.mid){
        assert.equal(a.peakMatch?.matchId,r.mid,'Missing/wrong canonical peakMatch on '+r.id);
        assert.ok(sameName(a.peakMatch.player1Name,r.names[0])&&sameName(a.peakMatch.player2Name,r.names[1]),'Wrong archived witness names on '+r.id);
      }else if(r!==noWitness)assert.equal(a.peakMatch,null,'Null strength must have a null witness');
      await search.fill(r.place);
      const row=table.locator('tbody tr').filter({has:page.getByRole('cell',{name:isoToGB(r.date),exact:true})})
        .filter({has:page.locator('.tournament-name',{hasText:r.place})});
      await verify(row).toHaveCount(1);
      const cell=row.locator('td.match-strength-value').nth(1),button=cell.getByRole('button');
      await verify(cell).toHaveText(r.display);
      if(!r.mid){
        await verify(cell.locator('a,button,[role=button],[role=link],[tabindex]')).toHaveCount(0);
        checked.push({edition:r.id,plain:r.display});continue;
      }
      await verify(button).toHaveText(r.display);
      const label=await button.getAttribute('aria-label')||'';
      assert.ok(r.names.every(n=>hasName(label,n)),'Missing player names on accessible peak button '+r.id);
      const tooltip=page.locator('.tournament-peak-tooltip[role=tooltip]:visible');
      const checkTip=async()=>{
        await verify(tooltip).toBeVisible();
        const info=await tooltip.innerText();
        assert.ok(r.names.every(n=>hasName(info,n)),'Tooltip on '+r.id+' showed '+JSON.stringify(info));
        const id=await tooltip.getAttribute('id');
        assert.ok(id&&(await button.getAttribute('aria-describedby')||'').split(/\s+/).includes(id),'Tooltip not associated with peak button');
      };
      if(!mobile){
        await button.hover();await checkTip();
        await page.mouse.move(0,0);await verify(tooltip).toHaveCount(0);
        // Establish keyboard focus independently of hover; Tab enters the peak from its preceding tab stop.
        await button.focus();await page.keyboard.press('Shift+Tab');await verify(tooltip).toHaveCount(0);
        await page.keyboard.press('Tab');await verify(button).toBeFocused();await checkTip();
      }
      const base=page.url(),matchUrl=new URL('/matches/id/'+r.mid+'?view=details',origin).href;
      const [response]=await Promise.all([page.waitForResponse(resp=>new URL(resp.url()).pathname==='/api/archives/match-details/'+r.tp && resp.ok()),
        mobile?button.tap():r===rows[0]?button.click():button.press('Enter')]);
      await verify(page).toHaveURL(matchUrl);
      const loaded=unpack(await response.body());assert.deepEqual([loaded.q?.MatchId,loaded.m001,loaded.m002],[r.mid,r.tp,r.id]);
      const modal=page.getByRole('dialog',{name:/^Match Details$/i});
      await verify(modal).toBeVisible();await verify(page.locator('app-tournament-modal:visible')).toHaveCount(0);
      const players=modal.locator('.bb-players-2col:visible .bb-player-name');
      await verify(players).toHaveCount(2);
      for(const [i,name] of r.names.entries())assert.ok(hasName(await players.nth(i).innerText(),name),'Wrong match player '+(i+1)+' on '+r.id);
      // Desktop exercises the explicit Close, mobile the browser Back while the dialog is still open.
      if(!mobile){await modal.getByRole('button',{name:'Close',exact:true}).click();await verify(modal).toHaveCount(0);}
      if(page.url()!==base)await page.goBack();
      await verify(page).toHaveURL(base);await verify(modal).toHaveCount(0);await verify(search).toHaveValue(r.place);await verify(button).toHaveText(r.display);
      checked.push({edition:r.id,peak:r.display,canonical:r.mid,matchDetails:true,...(mobile?{touchAndBack:true}:{hoverFocusAndClose:true})});
    }
    // Archive request paths legitimately use TP. No browser-visible navigation may use the source IDs.
    for(const url of [...addresses,page.url()])for(const id of rows.flatMap(r=>[r.id,r.tp,...(r.players||[])]).filter(Boolean))
      assert.ok(!new RegExp('(?:^|\\D)'+id+'(?:\\D|$)').test(decodeURIComponent(url)),'Source ID leaked into browser URL: '+url);
    assert.deepEqual(errors,[],'Uncaught browser errors');
    console.log(JSON.stringify({mode:live?'live-unmocked':'offline-fixture',viewport:mobile?'390x844':'1440x900',checked}));
  }finally{await context.close();}
}
try{await run(false);await run(true);}finally{await browser.close();}
