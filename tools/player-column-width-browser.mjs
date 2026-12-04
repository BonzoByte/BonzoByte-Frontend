// Without a URL, check the built app with a deterministic two-page roster.
// With a URL, measure the real public directory without intercepting requests.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync} from 'node:zlib';

const require = createRequire(import.meta.url);
const bundled = path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || (existsSync(bundled) ? bundled : 'playwright'));
const chrome = process.env.CHROME_PATH || [process.env.ProgramFiles, process.env['ProgramFiles(x86)']]
  .filter(Boolean).map(p=>path.join(p,'Google/Chrome/Application/chrome.exe')).find(existsSync);
const live = Boolean(process.argv[2]), origin = new URL(process.argv[2] || 'http://localhost').origin;
const dist = fileURLToPath(new URL('../dist/frontend/browser/',import.meta.url));
const short = 'Sinner Jannik';
const fixture = Array.from({length:105}, (_,i)=>({playerTPId:1000+i, countryISO2:'IT',countryISO3:'ITA',
  tournamentTypeId:i%2+1, averageTSMean:200-i, playerName:i===0?short:i===101?'Alexandria-Cristina De Oliveira Albuquerque Fernandez De La Torre':('Player '+i)}));
const browser = await chromium.launch({executablePath:chrome, headless:true});
try {
  for (const width of [1440,390]) {
    const ctx = await browser.newContext({viewport:{width,height:900},locale:'en-US',serviceWorkers:'block'});
    try {
      if (!live) await ctx.route('**/*',async r=>{
        const u=new URL(r.request().url()), p=u.pathname;
        if(u.origin!==origin) return r.abort();
        if(p==='/api/archives/players/manifest') return r.fulfill({json:{players:{url:'width.br',version:'width'}}});
        if(p==='/api/archives/players/index/width.br') return r.fulfill({body:brotliCompressSync(JSON.stringify(fixture))});
        if(p.startsWith('/api/')) return r.fulfill({status:404,json:{}});
        const f=path.resolve(dist,p==='/players'?'index.html':p.slice(1));
        return f.startsWith(dist)&&existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404});
      });
      const page=await ctx.newPage(), rows=page.locator('tbody td.col-player'), header=page.locator('th.col-player');
      const decline=page.getByRole('button',{name:/reject all optional/i});
      await page.addLocatorHandler(decline,()=>decline.click(),{times:1});
      await page.goto(origin+'/players',{waitUntil:'domcontentloaded'});
      async function measure(){
        await rows.first().waitFor();
        const metrics=await header.evaluate(async th=>{
          await document.fonts.ready;
          const cells=[th,...th.closest('table').querySelectorAll('tbody .col-player')];
          const contentWidth=cell=>{
            const range=document.createRange();range.selectNodeContents(cell);
            const s=getComputedStyle(cell);
            return range.getBoundingClientRect().width + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) +
              (parseFloat(s.borderLeftWidth)+parseFloat(s.borderRightWidth))/2;
          };
          return {actual:th.getBoundingClientRect().width,needed:Math.max(...cells.map(contentWidth))};
        });
        assert.ok(Math.abs(metrics.actual-metrics.needed)<=1.5,JSON.stringify({width,...metrics}));
        return metrics.actual;
      }
      const first=await measure();
      const firstName=await rows.first().innerText();
      await page.locator('.pagination-center-wrapper button').last().click();
      await page.waitForFunction(old=>document.querySelector('tbody td.col-player')?.innerText!==old,firstName);
      const second=await measure();
      if(!live) assert.ok(second>294 && second>first,'Long label must grow beyond the old cap');
      await page.locator('input.topbar-search').fill(short);
      await page.waitForFunction(()=>document.querySelectorAll('tbody td.col-player').length===1 && document.querySelector('tbody td.col-player').textContent.includes('Sinner'));
      const filtered=await measure();
      assert.ok(filtered<Math.max(first,second),'Single-player search should shrink the column');
      console.log(JSON.stringify({origin,viewport:width,first,second,filtered}));
    } finally {await ctx.close();}
  }
} finally {await browser.close();}
