// Offline smoke on built assets and two real archive files per player.
import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {brotliCompressSync} from 'node:zlib';
import {sasaPath,sasaStory} from '../server/archive-sasa.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [build,archives]=process.argv.slice(2);
assert.ok(build && archives,'Pass built browser directory and companion player archive directory');
const index=[{playerTPId:401375,playerName:'Hirszon Sasa'}, {playerTPId:401441,playerName:'Koll Helge'}];
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
try {
 const page=await browser.newPage({viewport:{width:360,height:800},locale:'en-GB'}), seen=new Set();
 await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),p=u.pathname;
   if(u.hostname!=='localhost')return r.abort();
   if(p===sasaPath)return r.fulfill({contentType:'text/html',body:sasaStory});
   if(p==='/api/archives/players/manifest')return r.fulfill({json:{players:{url:'sample.br',version:'test'}}});
   if(p==='/api/archives/players/index/sample.br')return r.fulfill({body:brotliCompressSync(JSON.stringify(index))});
   const m=p.match(/^\/api\/archives\/players\/(matches|ts)\/(401375|401441)$/);
   if(m){seen.add(m[1]+m[2]);return r.fulfill({body:readFileSync(path.join(archives,m[1],m[2]+'.br'))});}
   if(p.startsWith('/api/'))return r.fulfill({status:404,json:{}});
   const file=path.join(build,p.startsWith('/players')?'index.html':p.slice(1));
   if(!existsSync(file))return r.fulfill({status:404});
   const type={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml'}[path.extname(file)];
   return r.fulfill({path:file,contentType:type||'application/octet-stream'});
 });
 await page.goto('http://localhost/players');
 const reject=page.getByRole('button',{name:/reject all optional/i});
 await page.addLocatorHandler(reject,()=>reject.click(),{times:1});
 await page.locator('a[href="/players/compare"]').click({timeout:18000});
 for(const [i,q] of ['hirsz','koll'].entries()){
   await page.locator('#find'+i).fill(q);
   await page.locator('.options button').first().click();
 }
 const wp=page.locator('tr').filter({has:page.locator('th',{hasText:/^WP/})}).first();
 await wp.waitFor(); assert.match(await wp.innerText(),/%/);
 await page.locator('input[type=date]').fill('1994-03-27');
 assert.doesNotMatch(await wp.innerText(),/%/);
 assert.match(await page.locator('tbody tr').first().innerText(),/0–3/);
 assert.match(await page.locator('tbody tr').first().innerText(),/0–0/);
 await page.locator('select').last().selectOption('S3');
 assert.doesNotMatch(await wp.innerText(),/%/);
 assert.ok(await page.locator('main.panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 assert.equal(seen.size,4);
 const close=page.locator('main.panel').getByRole('button',{name:'Close',exact:true});
 const box=await close.boundingBox();assert.ok(box && box.width>=44 && box.height>=44);
 const panel=page.locator('main.panel');
 assert.notEqual(await panel.evaluate(el=>getComputedStyle(el).backdropFilter),'none');
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await panel.evaluate(el=>getComputedStyle(el).backdropFilter),'none');
 await close.focus();await page.keyboard.press('Enter');await page.waitForURL('http://localhost/players');
 await page.goto('http://localhost'+sasaPath);
 await page.locator('a[href="/players/compare"]').click();
 await close.click();await page.waitForURL('http://localhost'+sasaPath);
 await page.goto('http://localhost/players/compare');
 await close.click();await page.waitForURL('http://localhost/players');
 console.log('360px guest: archive data, width, glass/reduced motion, 44px close, keyboard, list/story returns and direct-link fallback OK.');
}finally{await browser.close();}
