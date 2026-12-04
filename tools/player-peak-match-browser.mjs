// node tools/player-peak-match-browser.mjs --fixture <built-browser-dir> | --live [origin]
// No server or output files. Live reads are never fulfilled from fixtures.
import assert from 'node:assert/strict';
import {existsSync,statSync} from 'node:fs';
import {homedir} from 'node:os';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync,brotliDecompressSync} from 'node:zlib';

const [mode='--fixture',arg,...rest]=process.argv.slice(2);
assert.ok(['--fixture','--live'].includes(mode)&&!rest.length,'Expected --fixture [built-browser-dir] or --live [origin]');
const live=mode==='--live',origin=live?new URL(arg||'https://bonzobyte.com').origin:'http://localhost';
const dist=live?null:path.resolve(arg||fileURLToPath(new URL('../dist/frontend/browser/',import.meta.url)));
if(!live)assert.ok(existsSync(path.join(dist,'index.html')),'Pass the compiled beta browser directory to --fixture');
const require=createRequire(import.meta.url);
const bundled=path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium,expect}=require(createRequire(require.resolve(process.env.PLAYWRIGHT_MODULE||(existsSync(bundled)?bundled:'playwright'))).resolve('playwright/test'));
const chrome=process.env.CHROME_PATH||[process.env.ProgramFiles,process.env['ProgramFiles(x86)']].filter(Boolean)
  .map(dir=>path.join(dir,'Google/Chrome/Application/chrome.exe')).find(existsSync);

// Fixed December 4 public evidence: the player's POST M_ALL maximum, never a rounded PRE value.
const sinner={p:621848,name:'Sinner Jannik',opp:'Tabur Clement',other:621858,peak:41.55751207724965,mid:1858796,tp:827209865,
  at:'2026-05-26T20:15:00',edition:239675,event:'Paris (French open)',tour:'ATP',iso:'ITA',result:'3:0',sets:'6:1 6:3 6:4'};
const sabalenka={p:567329,name:'Sabalenka Aryna',opp:'Krejcikova Barbora',other:542101,peak:40.4111540566021,mid:1852525,tp:827172391,
  at:'2026-05-07T21:10:00',edition:238623,event:'Roma',tour:'WTA',iso:'BLR'};
const weal={p:401410,name:'Weal Nick',peak:null,tour:'ATP',iso:'GBR'};
// This exact maximum exists in the rating history but has no admitted match row.
const held={p:434806,name:'Massu Nicolas',peak:32.83164449390849,tour:'ATP',iso:'CHI',tp:821379297,at:'1998-09-12T00:00:00'};
const examples=[sinner,sabalenka];
const pack=(v,pad=0)=>brotliCompressSync(Buffer.from(JSON.stringify(v)+' '.repeat(pad)));
function unpack(bytes){
  // Sinner's real compressed history starts with 0x5b ('['). Prefix sniffing is incorrect.
  for(let i=0;i<3;i++){try{bytes=brotliDecompressSync(bytes);}catch{break;}}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
const words=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const hasName=(s,n)=>words(n).every(w=>words(s).includes(w));
const isIndex=p=>/^\/api\/archives\/players\/index\/[^/]+$/.test(p);
const entityRead=p=>/\/(?:archives\/)?(?:players?\/(?!index\/|manifest(?:$|[./]))|match-links\/|match-details\/|matches\/(?:summary|id)\/|tournaments\/matches\/)/i.test(p);
const parts=u=>new URL(u).pathname;
function indexRow(r){return {playerName:r.name,playerTPId:r.p,peakTsMean:r.peak,currentTsMean:25,
  tournamentTypeId:r.tour==='WTA'?2:1,countryISO3:r.iso,numberOfMatches:20,ratingHistoryMatches:r.peak===null?0:2};}
const fixtureRows=[...Array.from({length:220},(_,i)=>indexRow({name:'QA Seed '+i,p:710000+i,peak:31+i/1000,tour:'ATP',iso:'ITA'})),
  ...[sinner,sabalenka,weal,held].map(indexRow)];
const hash=s=>createHash('sha256').update(s).digest('hex');
const indexBytes=pack(fixtureRows),manifestVersion=hash(indexBytes),fixtureRelease=hash('player peak browser fixture');
const slug='players.rally.'+manifestVersion.slice(0,16)+'.br';
function summary(r){return {matchId:r.mid,matchTPId:r.tp,tournamentEventTPId:r.edition,tournamentTypeName:r.tour,
  dateTime:r.at,tournamentEventName:r.event,roundName:'1st round',isFinished:true,
  result:r.result,resultDetails:r.sets,player1TPId:r.p,player1Name:r.name,player2TPId:r.other,player2Name:r.opp};}
function lite(r){return {l01:r.tp,l02:r.at,l03:true,l04:r.event,l10:r.tour,l12:'1st round',l13:r.p,l14:r.name,l20:r.other,l21:r.opp,
  l27:r.result,l28:r.sets,l32:r.edition,l38:'Validated',l40:true,l41:true,l44:r.mid};}
function detail(r){return {m001:r.tp,m002:r.edition,m003:r.at,m004:r.p,m005:r.other,m023:r.peak,m025:27,m027:r.peak-.004,m029:26,
  m656:true,q:{MatchId:r.mid},p1:{p01:r.p,p02:r.name},p2:{p01:r.other,p02:r.opp},
  t:{t01:r.edition,t02:r.event,t13:r.tour},n:null,o:[]};}
const histories=new Map(examples.map(r=>{
  // The earlier synthetic decoy displays the SAME rounded TS, but must never win the exact comparison.
  const h={p:r.p,s:{M_ALL:[{m:r.tp-1,d:'2026-01-03T12:00:00',t:r.peak-.001,s:1.6},{m:r.tp,d:r.at,t:r.peak,s:1.6}]}};
  const bytes=pack(h,r===sinner?65536:0);
  if(r===sinner)assert.equal(bytes[0],0x5b,'Fixture must exercise the live Brotli byte collision');
  assert.deepEqual(unpack(bytes),h);return [r.p,bytes];
}));
async function fixture(route){
  const u=new URL(route.request().url()),p=u.pathname;
  if(u.origin!==origin)return route.abort();
  const headers={'X-BB-Release':fixtureRelease};
  const archive=b=>route.fulfill({body:b,headers,contentType:'application/octet-stream'});
  if(p==='/api/archives/players/manifest')return route.fulfill({headers,json:{players:{url:slug,version:manifestVersion}}});
  if(p==='/api/archives/players/index/'+slug)return archive(indexBytes);
  for(const r of examples){
    if(p==='/api/archives/players/ts/'+r.p)return archive(histories.get(r.p));
    if(p==='/api/archives/players/matches/'+r.p)return archive(pack([lite(r)]));
    if(p==='/api/match-links/legacy/'+r.tp||p==='/api/match-links/'+r.mid)return route.fulfill({json:{match:summary(r)}});
    if(p==='/api/archives/match-details/'+r.tp)return archive(pack(detail(r)));
    if(p==='/api/archives/daily/'+r.at.slice(0,10).replaceAll('-',''))return route.fulfill({headers,json:[summary(r)]});
  }
  if(p==='/api/archives/players/ts/'+held.p)return archive(pack({p:held.p,s:{M_ALL:[
    {m:held.tp-1,d:'1998-09-11T00:00:00',t:held.peak-.001,s:1},{m:held.tp,d:held.at,t:held.peak,s:1}]}}));
  // Deliberately admit an otherwise plausible, same-display but lower synthetic match.
  if(p==='/api/archives/players/matches/'+held.p)return archive(pack([
    lite({...held,tp:held.tp-1,at:'1998-09-11T00:00:00',mid:900001,edition:900002,event:'Fixture only',other:900003,opp:'QA Decoy'})]));
  if(p==='/api/archives/daily/19980912')return route.fulfill({headers,json:[]});
  if(p.startsWith('/api/'))return route.fulfill({status:404,json:{code:'NOT_IN_QA_FIXTURE'}});
  const file=path.resolve(dist,'.'+(p==='/players'||/^\/matches\/id\/\d+$/.test(p)?'/index.html':decodeURIComponent(p)));
  if(!file.startsWith(dist+path.sep)||!statSync(file,{throwIfNoEntry:false})?.isFile())return route.fulfill({status:404});
  return route.fulfill({path:file});
}
const browser=await chromium.launch({executablePath:chrome,headless:true});
async function check({mobile=false,hr=false}={}){
  const locale=hr?'hr-HR':'en-GB',width=mobile?390:1440;
  const context=await browser.newContext({locale,timezoneId:'Europe/Zagreb',viewport:{width,height:mobile?844:900},
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  const timeout=live?60000:12000,verify=expect.configure({timeout});
  try{
    await context.addInitScript(lang=>localStorage.setItem('bonzobyte.ui.language.v1',lang),hr?'hr':'en');
    await context.route('**/*',route=>{
      if(!['GET','HEAD','OPTIONS'].includes(route.request().method()))return route.abort();
      return live?route.continue():fixture(route);
    });
    const page=await context.newPage(),directory=origin+'/players',addresses=[],entity=[],apiReads=[],replies=[],errors=[],checked=[];
    page.setDefaultTimeout(timeout);
    page.on('request',req=>{
      if(!['fetch','xhr'].includes(req.resourceType()))return;
      const p=parts(req.url());
      if(entityRead(p))entity.push(p);
      if(p.startsWith('/api/'))apiReads.push(req.url());
    });
    page.on('response',resp=>{const p=parts(resp.url());if(resp.ok()&&entityRead(p))replies.push({p,resp});});
    page.on('framenavigated',frame=>{if(frame===page.mainFrame())addresses.push(frame.url());});
    page.on('pageerror',err=>errors.push(err.message));
    const consent=page.getByRole('button',{name:hr?/Odbij sve neobavezno/i:/Reject all optional/i});
    await page.addLocatorHandler(consent,()=>consent.click(),{times:1});
    const [idx]=await Promise.all([page.waitForResponse(r=>r.ok()&&isIndex(parts(r.url()))),page.goto(directory,{waitUntil:'domcontentloaded'})]);
    const index=unpack(await idx.body());
    const app=page.locator('app-players'),table=app.locator('table.match-table'),search=app.locator('.topbar-search');
    const header=table.getByRole('columnheader',{name:hr?/Vršni TS|Najviši TS/:/Peak TS/});
    const body=table.locator('tbody tr'),label=app.locator('.pagination-center-wrapper input');
    await verify(page.locator('html')).toHaveAttribute('lang',hr?/^hr\b/i:/^en\b/i);
    await verify(header).toBeVisible();
    const col=await header.evaluate(el=>el.cellIndex);
    const first=await body.first().locator('.col-player').innerText();
    const count=await body.count();
    assert.ok(count>=50,'Expected a populated first directory page');
    const firstPageReads=apiReads.length;
    await app.locator('.pagination-center-wrapper button').last().click();
    await verify(label).toHaveValue('2');await verify(body.first().locator('.col-player')).not.toHaveText(first);
    assert.ok(await body.count()>=50,'Expected a populated second directory page');
    // Let delayed hover/prefetch timers fire; neither row rendering nor pagination is intent.
    await page.waitForTimeout(400);
    const select=async r=>{
      const matches=index.filter(x=>x.playerTPId===r.p);
      assert.equal(matches.length,1,'Missing/duplicate player '+r.p);
      const [datum]=matches;assert.equal(datum.peakTsMean,r.peak,'Wrong published peak for '+r.name);
      assert.ok(hasName(datum.playerName,r.name),'Wrong player identity for '+r.p);
      await search.fill(datum.playerName);
      const row=body.filter({has:page.locator('td.col-player .clickable-text',{hasText:datum.playerName})});
      await verify(row).toHaveCount(1);return row.locator('td').nth(col);
    };
    const nullCell=await select(weal);
    await verify(nullCell).toHaveText('—');
    await verify(nullCell.locator('button,a,[role=button],[role=link],[tabindex]')).toHaveCount(0);
    if(mobile)await nullCell.tap();else await nullCell.click();
    await verify(page).toHaveURL(directory);await verify(page.getByRole('dialog')).toHaveCount(0);
    const verifyDirectory=()=>assert.deepEqual(entity,[],'Per-player/match requests before first intentional peak interaction: '+JSON.stringify(entity));
    verifyDirectory();
    // Detect a new endpoint too, not just the entity routes known to this tester. Page two and
    // searching must render locally, without a batch of id- or query-keyed HTTP lookups.
    const shapes=new Map();
    for(const url of apiReads){const shape=parts(url).replace(/\d+/g,':id');shapes.set(shape,(shapes.get(shape)||0)+1);}
    for(const [shape,n] of shapes)assert.ok(n<10,'Repeated directory-render requests ('+n+'): '+shape);
    assert.ok(apiReads.length-firstPageReads<10,'Directory paging/search triggered '+(apiReads.length-firstPageReads)+' API reads');
    for(const r of mobile||hr?[sinner]:examples){
      const cell=await select(r),display=new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2}).format(r.peak);
      const button=cell.getByRole('button');
      await verify(button).toHaveText(display);
      if(r===sinner)verifyDirectory();
      const started=entity.length;
      if(!mobile){
        // Sinner: hover+mouse click. WTA: arrive by real Tab, activate with Enter (no mouse hover).
        if(r===sinner)await button.hover();
        else{
          await page.mouse.move(0,0);
          await search.focus();
          for(let n=0;n<40&&!await button.evaluate(el=>el===document.activeElement);n++)await page.keyboard.press('Tab');
          await verify(button).toBeFocused();
        }
        const tip=page.getByRole('tooltip');
        await verify(tip).toBeVisible();
        await verify.poll(async()=>hasName(await tip.innerText(),r.opp),{message:'Tooltip must name '+r.opp}).toBe(true);
        await verify(tip).toContainText(hr?'Protivnik:':'Opponent:');
        const tipId=await tip.getAttribute('id');
        assert.ok(tipId&&(await button.getAttribute('aria-describedby')||'').split(/\s+/).includes(tipId),'Tooltip must describe the peak control');
        assert.ok(!hasName(await tip.innerText(),weal.name),'Stale player tooltip');
        await verify(page).toHaveURL(directory);
      }
      if(mobile)await button.tap();else if(r===sinner)await button.click();else await button.press('Enter');
      await verify(page).toHaveURL(origin+'/matches/id/'+r.mid+'?view=details');
      const modal=page.getByRole('dialog',{name:hr?'Detalji meča':'Match Details',exact:true});
      await verify(modal).toBeVisible();
      await verify(page.getByRole('dialog')).toHaveCount(1);
      const names=modal.locator('.bb-players-2col:visible .bb-player-name');
      await verify(names).toHaveCount(2);
      for(const [i,name] of [r.name,r.opp].entries())await verify.poll(async()=>hasName(await names.nth(i).innerText(),name),{message:'Dialog side '+(i+1)+' must show '+name}).toBe(true);
      const bodyFor=async p=>{
        await verify.poll(()=>replies.some(e=>e.p===p),{message:'No successful '+p+' browser read'}).toBe(true);
        return unpack(await replies.find(e=>e.p===p).resp.body());
      };
      const history=await bodyFor('/api/archives/players/ts/'+r.p);
      assert.equal(history.p,r.p);
      const points=history.s.M_ALL;assert.equal(Math.max(...points.map(x=>x.t)),r.peak);
      assert.deepEqual(points.filter(x=>x.t===r.peak).map(x=>[x.m,x.d.slice(0,10)]),[[r.tp,r.at.slice(0,10)]]);
      const membership=await bodyFor('/api/archives/players/matches/'+r.p);
      const hits=membership.filter(row=>row.l01===r.tp);
      assert.equal(hits.length,1);const [row]=hits;
      assert.deepEqual([row.l44,row.l03,row.l10,row.l13,row.l20],[r.mid,true,r.tour,r.p,r.other]);
      assert.ok(hasName(row.l14,r.name)&&hasName(row.l21,r.opp),'Wrong player archive membership');
      const raw=await bodyFor('/api/archives/match-details/'+r.tp);
      assert.deepEqual([raw.q?.MatchId,raw.m001,raw.m002,raw.m004,raw.m005,raw.m023],[r.mid,r.tp,r.edition,r.p,r.other,r.peak]);
      const reads=entity.slice(started);
      for(const p of reads){const id=/\/players\/(?:ts|matches|details)\/(\d+)/.exec(p)?.[1];
        if(id)assert.equal(+id,r.p,'Lookup for unrelated directory row: '+p);}
      if(!mobile){await modal.locator('button.close-button').and(modal.getByRole('button',{name:hr?'Zatvori':'Close',exact:true})).click();await verify(modal).toHaveCount(0);}
      if(page.url()!==directory)await page.goBack();
      await verify(page).toHaveURL(directory);await verify(page.getByRole('dialog')).toHaveCount(0);
      await verify(search).toHaveValue(index.find(x=>x.playerTPId===r.p).playerName);await verify(button).toHaveText(display);
      checked.push({player:r.name,peak:display,opponent:r.opp,canonical:r.mid,points:points.length,via:mobile?'single cold tap + Back':r===sinner?'hover + click + Close/Back':'Tab + Enter + Close/Back'});
    }
    if(!mobile&&!hr){
      const cell=await select(held),button=cell.getByRole('button');
      await verify(button).toHaveText('32.83');
      const beforeHeld=entity.length;
      await button.hover();
      await verify(page.getByRole('tooltip')).toHaveText(/No verified match for this peak/i);
      await verify(button).toHaveAttribute('aria-disabled','true');
      await button.focus();await page.keyboard.press('Enter');
      await verify(page).toHaveURL(directory);await verify(page.getByRole('dialog')).toHaveCount(0);
      assert.ok(!entity.slice(beforeHeld).some(p=>/match-details\/|match-links\//.test(p)),'Held-only peak should not retrieve match details or a canonical fallback');
      checked.push({player:held.name,peak:'32.83',publicMatch:null});
    }
    for(const address of addresses)assert.ok(!examples.some(r=>[r.tp,r.p,r.other,r.edition].some(id=>new RegExp('(?:^|\\D)'+id+'(?:\\D|$)').test(address))),'Source ID leaked in browser URL '+address);
    assert.deepEqual(errors,[],'Uncaught browser errors');
    console.log(JSON.stringify({mode:live?'production-unmocked':'offline-fixture',locale,width,rowsOnPageOne:count,perRowReadsBeforeIntent:0,nullPlayer:weal.name,checked}));
  }finally{await context.close();}
}
try{await check();await check({mobile:true});if(!live)await check({hr:true});}finally{await browser.close();}
