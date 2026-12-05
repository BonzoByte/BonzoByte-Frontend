// node tools/player-latest-match-browser.mjs --fixture <compiled-browser-dir> | --live https://bonzobyte.com
// Fixture serves real compiled Angular in Chromium without networking. Live never substitutes an HTTP response.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync,brotliDecompressSync} from 'node:zlib';

const [mode='--fixture',arg,...rest]=process.argv.slice(2);
assert.ok(['--live','--fixture'].includes(mode)&&!rest.length,'Expected --live [origin] or --fixture [compiled-browser-dir]');
const live=mode==='--live',origin=live?new URL(arg||'https://bonzobyte.com').origin:'http://localhost';
const dist=live?null:path.resolve(arg||fileURLToPath(new URL('../dist/frontend/browser/',import.meta.url)));
if(!live)assert.ok(existsSync(path.join(dist,'index.html')),'Expected a compiled beta browser directory');
const require=createRequire(import.meta.url);
const bundled=path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium,expect}=require(createRequire(require.resolve(process.env.PLAYWRIGHT_MODULE||(existsSync(bundled)?bundled:'playwright'))).resolve('playwright/test'));
const chrome=process.env.CHROME_PATH||[process.env.ProgramFiles,process.env['ProgramFiles(x86)']].filter(Boolean)
  .map(dir=>path.join(dir,'Google/Chrome/Application/chrome.exe')).find(existsSync);
const pid=621848,self='Sinner Jannik';
// Independent Dec 4 oracle, not inferred from the page under test. By convention, TP is never a route ID.
const peak={value:41.55751207724965,display:'41.56',opp:'Tabur Clement',other:621858,tp:827209865,id:1858796,
  at:'2026-05-26T20:15:00',edition:239675,event:'Paris (French open)',round:'1st round',score:'3:0',sets:'6:1 6:3 6:4'};
const latest={value:41.44589105449491,display:'41.45',opp:'Zverev Alexander',other:550793,tp:827305281,id:1874331,
  at:'2026-07-12T17:05:00',edition:240949,event:'Wimbledon',round:'finals',score:'3:1',sets:'6:7(7) 7:6(2) 6:3 6:4'};
const initial={id:401410,name:'Weal Nick'};
const missing={id:790002,name:'QA Unpublished Tail'};
const rated25={id:790003,name:'QA Rated Twentyfive'};
const pathOf=url=>new URL(url).pathname;
const isIndex=p=>/^\/api\/archives\/players\/index\/[^/]+$/.test(p);
const isEntity=p=>/\/(?:archives\/)?(?:players?\/(?!index\/|manifest(?:$|[./]))|match-links\/|match-details\/|matches\/(?:summary|id)\/|tournaments\/matches\/)/i.test(p);
const pack=(value,padding=0)=>brotliCompressSync(Buffer.from(JSON.stringify(value)+' '.repeat(padding)));
function unpack(bytes){
  // A raw Brotli stream may start with '['; Chromium may alternatively have decoded Content-Encoding.
  for(let i=0;i<3;i++){try{bytes=brotliDecompressSync(bytes);}catch{break;}}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
const words=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const hasName=(s,name)=>words(name).every(w=>words(s).includes(w));
const hash=s=>createHash('sha256').update(s).digest('hex');
function compact(r){
  return {l01:r.tp,l02:r.at,l03:true,l04:r.event,l10:'ATP',l12:r.round,l13:pid,l14:self,l20:r.other,l21:r.opp,
    l27:r.score.replace(':',''),l28:r.score+' '+r.sets,l32:r.edition,l38:'Validated',l40:true,l41:true,l44:r.id};
}
function named(r){
  return {matchId:r.id,matchTPId:r.tp,tournamentEventTPId:r.edition,tournamentTypeName:'ATP',dateTime:r.at,tournamentEventName:r.event,
    roundName:r.round,isFinished:true,player1TPId:pid,player1Name:self,player2TPId:r.other,player2Name:r.opp,result:r.score.replace(':',''),resultDetails:r.score+' '+r.sets};
}
function detail(r){
  return {m001:r.tp,m002:r.edition,m003:r.at,m004:pid,m005:r.other,m010:r.score.replace(':',''),m011:r.score+' '+r.sets,m023:r.value,
    m027:r===latest?41.38564976096224:41.55366406502554,
    m656:true,q:{MatchId:r.id},p1:{p01:pid,p02:self},p2:{p01:r.other,p02:r.opp},t:{t01:r.edition,t02:r.event,t13:'ATP'},n:null,o:[]};
}
function fixtures(){
  const series=new Map(),members=new Map();
  const point=(m,d,t)=>({m,d,t,s:1});
  const row=(id,playerName,points,currentTsMean,peakTsMean)=>{
    series.set(id,{p:id,s:{M_ALL:points}});
    return {playerTPId:id,playerName,tournamentTypeId:1,countryISO3:'ITA',ratingHistoryMatches:points.length,currentTsMean,peakTsMean};
  };
  // An earlier identical rating with a later date and larger source ID must not replace the tail.
  const sinnerPoints=[point(peak.tp,peak.at,peak.value),point(827999999,'2026-08-03T11:00:00',latest.value),
    point(827300938,'2026-07-10T17:20:00',41.38564976096224),point(latest.tp,latest.at,latest.value)];
  const decoy={...compact(latest),l01:827999999,l02:'2026-08-03T11:00:00',l20:790006,l21:'QA Calendar Decoy',l44:1999999};
  members.set(pid,[decoy,compact(latest),compact(peak)]);
  const day='2026-07-01T12:00:00',prior=829100001,tail=829100002;
  members.set(missing.id,[{...decoy,l01:prior,l02:day,l13:missing.id,l14:missing.name}]);
  // A nonempty rated history ending at exactly 25 can have a witness; this fixture's player is P2.
  members.set(rated25.id,[{...decoy,l01:tail+1,l02:day,l13:790005,l14:'QA Rated Opponent',l20:rated25.id,l21:rated25.name,l44:1999998}]);
  const index=[...Array.from({length:210},(_,i)=>row(710000+i,'QA Directory '+i,[point(829110000+i,day,30+i/1000)],30+i/1000,30+i/1000)),
    row(pid,self,sinnerPoints,latest.value,peak.value),row(initial.id,initial.name,[],25,null),
    row(missing.id,missing.name,[point(prior,day,30),point(tail,'2026-07-02T12:00:00',30)],30,30),
    row(rated25.id,rated25.name,[point(tail+1,day,25)],25,25)];
  const indexBytes=pack(index),version=hash(indexBytes),slug='players.rally.'+version.slice(0,16)+'.br';
  const headers={'X-BB-Release':hash('standalone latest fixture')};
  const sinnerBytes=pack(series.get(pid),65536);
  assert.equal(sinnerBytes[0],0x5b);assert.deepEqual(unpack(sinnerBytes),series.get(pid));
  return async route=>{
    const u=new URL(route.request().url()),p=u.pathname;
    if(u.origin!==origin)return route.abort();
    const json=data=>route.fulfill({headers,json:data});
    const bytes=body=>route.fulfill({headers,body,contentType:'application/octet-stream'});
    if(p==='/api/archives/players/manifest')return json({players:{url:slug,version}});
    if(p==='/api/archives/players/index/'+slug)return bytes(indexBytes);
    if(p==='/api/archives/match-details/'+(tail+1))return bytes(pack({m001:tail+1,q:{MatchId:1999998},m002:latest.edition,m003:day,
      m004:790005,m005:rated25.id,m656:true,m027:99,m023:99,m029:25.296,m025:25}));
    const player=/^\/api\/archives\/players\/(ts|matches)\/(\d+)$/.exec(p);
    if(player&&series.has(+player[2]))return bytes(player[1]==='matches'?pack(members.get(+player[2])||[]):+player[2]===pid?sinnerBytes:pack(series.get(+player[2])));
    for(const r of [peak,latest]){
      if(p==='/api/match-links/'+r.id)return json({match:named(r)});
      if(p==='/api/archives/match-details/'+r.tp)return bytes(pack(detail(r)));
      // The public daily endpoint uses named JSON, not the compressed player-membership format.
      if(p==='/api/archives/daily/'+r.at.slice(0,10).replaceAll('-',''))return json([named(r)]);
    }
    if(p.startsWith('/api/'))return route.fulfill({status:404,json:{code:'NOT_IN_QA_FIXTURE'}});
    const file=path.resolve(dist,'.'+(p==='/players'||/^\/matches\/id\/\d+$/.test(p)?'/index.html':decodeURIComponent(p)));
    if(!file.startsWith(dist+path.sep)||!statSync(file,{throwIfNoEntry:false})?.isFile())return route.fulfill({status:404});
    return route.fulfill({path:file});
  };
}
const fixture=live?null:fixtures(),browser=await chromium.launch({executablePath:chrome,headless:true});
async function check(mobile){
  const width=mobile?390:1440,context=await browser.newContext({locale:'en-GB',timezoneId:'Europe/Zagreb',serviceWorkers:'block',
    viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  const timeout=live?60000:12000,V=expect.configure({timeout});
  try{
    await context.addInitScript(()=>localStorage.setItem('bonzobyte.ui.language.v1','en'));
    await context.route('**/*',route=>{
      if(!['GET','HEAD','OPTIONS'].includes(route.request().method()))return route.abort();
      return live?route.continue():fixture(route);
    });
    const page=await context.newPage(),directory=origin+'/players',requests=[],responses=[],addresses=[],errors=[];
    page.setDefaultTimeout(timeout);
    page.on('request',req=>{if(['fetch','xhr'].includes(req.resourceType()))requests.push(pathOf(req.url()));});
    page.on('response',resp=>{const p=pathOf(resp.url());if(resp.ok()&&isEntity(p))responses.push({p,resp});});
    page.on('framenavigated',frame=>{if(frame===page.mainFrame())addresses.push(frame.url());});
    page.on('pageerror',e=>errors.push(e.message));
    const consent=page.getByRole('button',{name:/reject all optional/i});
    await page.addLocatorHandler(consent,()=>consent.click(),{times:1});
    const [idx]=await Promise.all([page.waitForResponse(r=>r.ok()&&isIndex(pathOf(r.url()))),page.goto(directory,{waitUntil:'domcontentloaded'})]);
    const index=unpack(await idx.body());
    const app=page.locator('app-players'),search=app.locator('.topbar-search'),table=app.locator('table.match-table'),rows=table.locator('tbody tr');
    const header=table.getByRole('columnheader',{name:/Latest TS/i});
    await V(header).toBeVisible(); const latestColumn=await header.evaluate(el=>el.cellIndex);
    const first=await rows.first().locator('.col-player').innerText(),pageOne=await rows.count();
    assert.ok(pageOne>=50,'Expected many directory rows');
    await app.locator('.pagination-center-wrapper button').last().click();
    await V(app.locator('.pagination-center-wrapper input')).toHaveValue('2');
    await V(rows.first().locator('.col-player')).not.toHaveText(first);assert.ok(await rows.count()>=50);
    const select=async(id,name)=>{
      const matches=index.filter(x=>x.playerTPId===id);assert.equal(matches.length,1,'Missing or duplicate '+name);
      const [datum]=matches;assert.ok(hasName(datum.playerName,name));
      await search.fill(datum.playerName);
      const row=rows.filter({has:page.locator('td.col-player .clickable-text',{hasText:datum.playerName})});
      await V(row).toHaveCount(1);return {datum,row};
    };
    const init=await select(initial.id,initial.name);assert.equal(init.datum.ratingHistoryMatches,0);assert.equal(init.datum.currentTsMean,25);
    const inert=init.row.locator('td').nth(latestColumn);
    await V(inert).toHaveText('25.00');await V(inert.locator('button,a,[role=button],[role=link],[tabindex]')).toHaveCount(0);
    if(mobile)await inert.tap();else await inert.click();
    await V(page).toHaveURL(directory);await V(page.getByRole('dialog')).toHaveCount(0);
    const {row,datum}=await select(pid,self);
    assert.equal(datum.peakTsMean,peak.value);assert.equal(datum.currentTsMean,latest.value,'Sinner oracle is pinned to 2026-12-04');
    const button=kind=>row.locator('button.player-'+kind+'-button');
    await V(button('peak')).toHaveText(peak.display);await V(button('latest')).toHaveText(latest.display);
    // Both screens rendered and the initial rating was touched. No player, match, or per-row manifest fetch.
    await page.waitForTimeout(450);assert.deepEqual(requests.filter(isEntity),[],'Unexpected directory entity reads before intent');
    const shapeCounts=new Map();for(const p of requests.filter(p=>p.startsWith('/api/'))){const shape=p.replace(/\d+/g,':id');shapeCounts.set(shape,(shapeCounts.get(shape)||0)+1);}
    for(const [shape,n] of shapeCounts)assert.ok(n<10,'Repeated directory-render requests '+shape+': '+n);
    const tipFor=kind=>page.locator('.player-'+kind+'-tooltip[role=tooltip]:visible');
    const tipCheck=async(kind,r)=>{
      const tip=tipFor(kind);await V(tip).toBeVisible();
      await V.poll(async()=>hasName(await tip.innerText(),r.opp),{message:kind+' must name '+r.opp}).toBe(true);
      assert.ok(!hasName(await tip.innerText(),r===peak?latest.opp:peak.opp),'Cross-metric tooltip bleed');
      if(kind==='latest'){
        await V(tip).toContainText('TS before: 41.39 → after: 41.45');
        await V(tip).toContainText('Change: +0.06');
      }else await V(tip).not.toContainText('Change:');
      const id=await tip.getAttribute('id');
      assert.ok(id&&(await button(kind).getAttribute('aria-describedby')||'').split(/\s+/).includes(id),'Tooltip not associated with '+kind);
    };
    const dialog=page.getByRole('dialog',{name:'Match Details',exact:true});
    const showAndReturn=async(r,activate,explicitClose)=>{
      await activate();await V(page).toHaveURL(origin+'/matches/id/'+r.id+'?view=details');
      await V(dialog).toBeVisible();await V(page.getByRole('dialog')).toHaveCount(1);
      const names=dialog.locator('.bb-players-2col:visible .bb-player-name');
      await V(names).toHaveCount(2);
      for(const [i,n] of [self,r.opp].entries())await V.poll(async()=>hasName(await names.nth(i).innerText(),n),{message:'Wrong Match Details side '+(i+1)}).toBe(true);
      await V(dialog.locator('.bb-result-main:visible')).toHaveText(new RegExp(r.score.replace(':','\\s*[:–-]\\s*')));
      await V(dialog.locator('.bb-result-sets:visible')).toHaveText(r.sets);
      await V.poll(()=>responses.some(x=>x.p==='/api/archives/match-details/'+r.tp)).toBe(true);
      const d=unpack(await responses.find(x=>x.p==='/api/archives/match-details/'+r.tp).resp.body());
      assert.deepEqual([d.q?.MatchId,d.m001,d.m002,d.m004,d.m005,d.m023],[r.id,r.tp,r.edition,pid,r.other,r.value]);
      if(explicitClose){await dialog.locator('button.close-button').and(dialog.getByRole('button',{name:'Close',exact:true})).click();await V(dialog).toHaveCount(0);}
      if(page.url()!==directory)await page.goBack();
      await V(page).toHaveURL(directory);await V(dialog).toHaveCount(0);await V(search).toHaveValue(datum.playerName);
    };
    if(mobile){
      await showAndReturn(latest,()=>button('latest').tap(),false); // cold single tap; no prior hover or focus
    }else{
      // Same mounted Sinner row: resolve both, switch back to cached Peak, then perform a real Latest click.
      for(const [kind,r] of [['peak',peak],['latest',latest],['peak',peak],['latest',latest]]){
        await button(kind).hover();await tipCheck(kind,r);await V(page).toHaveURL(directory);
      }
      await showAndReturn(latest,()=>button('latest').click(),true);
      await page.mouse.move(0,0);await search.focus();
      for(let n=0;n<40&&!await button('peak').evaluate(el=>el===document.activeElement);n++)await page.keyboard.press('Tab');
      await V(button('peak')).toBeFocused();await tipCheck('peak',peak);
      await page.keyboard.press('Tab');await V(button('latest')).toBeFocused();await tipCheck('latest',latest);
      await showAndReturn(latest,()=>button('latest').press('Enter'),true);
      await showAndReturn(peak,()=>button('peak').click(),true);
    }
    const archive=async p=>{await V.poll(()=>responses.some(x=>x.p===p)).toBe(true);return unpack(await responses.find(x=>x.p===p).resp.body());};
    const h=await archive('/api/archives/players/ts/'+pid),members=await archive('/api/archives/players/matches/'+pid);
    assert.equal(h.p,pid);assert.equal(h.s.M_ALL.length,datum.ratingHistoryMatches);
    const tail=h.s.M_ALL.at(-1);assert.deepEqual([tail.m,tail.t,tail.d],[latest.tp,latest.value,latest.at]);
    const hits=members.filter(r=>r.l01===tail.m);assert.equal(hits.length,1);
    assert.deepEqual([hits[0].l44,hits[0].l13,hits[0].l20,hits[0].l40,hits[0].l03],[latest.id,pid,latest.other,true,true]);
    if(live&&!mobile){
      // Independent loss on the opposite side. Delta from the rounded endpoints would incorrectly read -0.28.
      const {row:hingis}=await select(431575,'Hingis Martina');
      await hingis.locator('.player-latest-button').hover();
      const tip=tipFor('latest');await V(tip).toContainText('Rushiti Arlinda');
      await V(tip).toContainText('TS before: 35.99 → after: 35.71');await V(tip).toContainText('Change: -0.29');
    }
    if(!live&&!mobile){
      const withheld=await select(missing.id,missing.name),b=withheld.row.locator('.player-latest-button');
      await V(b).toHaveText('30.00');const before=requests.length;await b.hover();
      await V(b).toHaveAttribute('aria-disabled','true');await b.focus();await page.keyboard.press('Enter');
      await V(page).toHaveURL(directory);await V(dialog).toHaveCount(0);
      assert.ok(!requests.slice(before).some(p=>/match-links\/|match-details\//.test(p)),'Unpublished tail must not fall back to earlier exact rating');
      const rated=await select(rated25.id,rated25.name),control=rated.row.locator('.player-latest-button');
      await V(control).toHaveText('25.00');await control.hover();await V(tipFor('latest')).toContainText('QA Rated Opponent');
      await V(tipFor('latest')).toContainText('TS before: 25.30 → after: 25.00');
      await V(tipFor('latest')).toContainText('Change: -0.30');
    }
    for(const url of addresses)for(const id of [pid,peak.tp,latest.tp,peak.other,latest.other,peak.edition,latest.edition])
      assert.ok(!new RegExp('(?:^|\\D)'+id+'(?:\\D|$)').test(url),'Source ID leaked in browser address '+url);
    assert.deepEqual(errors,[],'Uncaught browser errors');
    console.log(JSON.stringify({mode:live?'live-unmocked':'offline-fixture',width,initialEntityReads:0,pageOne,historyPoints:h.s.M_ALL.length,
      latest:{value:latest.value,opponent:latest.opp,canonical:latest.id,score:latest.score},...(!mobile?{sinnerTooltip:'41.39 → 41.45; +0.06',...(live?{hingisTooltip:'35.99 → 35.71; -0.29'}:{})}:{}),peakSwitchAndKeyboard:!mobile,coldTapAndBack:mobile,
      zeroRatedInitial:'inert 25.00',...(!live&&!mobile?{heldTail:'no fallback',rated25:'P2 opponent shown'}:{})}));
  }finally{await context.close();}
}
try{await check(false);await check(true);}finally{await browser.close();}
