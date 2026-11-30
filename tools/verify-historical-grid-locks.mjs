// Regression for a real date-only archive row. Optional local build, same public API.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {stat} from 'node:fs/promises';
const [pw,exe,dist]=process.argv.slice(2), origin='https://bonzobyte.com';
const {chromium}=await import(pathToFileURL(pw));
const browser=await chromium.launch({executablePath:exe,headless:true});
try {
  for(const [width,zone] of [[1440,'Europe/Zagreb'],[390,'America/New_York']]){
    const ctx=await browser.newContext({viewport:{width,height:900},locale:'en-GB',timezoneId:zone,serviceWorkers:'block'});
    try{
      const page=await ctx.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      if(dist) await page.route(origin+'/**',async route=>{
        const u=new URL(route.request().url());
        if(!u.pathname.startsWith('/api/') && route.request().method()==='GET'){
          const file=path.resolve(dist,'.'+(u.pathname==='/matches'?'/index.html':decodeURIComponent(u.pathname)));
          if(file.startsWith(path.resolve(dist)+path.sep) && (await stat(file).catch(()=>null))?.isFile())return route.fulfill({path:file});
        }
        return route.continue();
      });
      await page.goto(origin+'/matches',{waitUntil:'domcontentloaded'});
      const rows=page.locator('tr[data-match-id]');
      await rows.first().waitFor({timeout:85000});
      const consent=page.getByRole('button',{name:/reject all optional/i}).first();
      if(await consent.isVisible())await consent.click();
      const date=page.locator('.date-dmy[inputmode="numeric"]');
      await date.fill('28/11/2026');await date.press('Enter');
      const row=rows.filter({hasText:/Mcphee Kaylah/i}).filter({hasText:/Dunne Katy/i}).first();
      await row.waitFor({timeout:60000});
      assert.match(await row.locator('.match-date-cell').innerText(),/28/);
      assert.equal(await row.locator('.details-icon-btn--locked').count(),0);
      const none=await rows.locator('.details-icon-btn--locked').count();assert.equal(none,0);
      const id=await row.getAttribute('data-match-id'), total=await rows.count();
      await row.locator('.details-cell button').click();
      const modal=page.locator('.bb-modal--match-details');
      await modal.locator('.bb-players-2col,.bb-panel').first().waitFor({timeout:35000});
      assert.equal(await modal.locator('.bb-error-title').count(),0);
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({width,zone,id,total,locks:none,detailsOpened:true,source:dist?'candidate':'public'}));
    }finally{await ctx.close();}
  }
}finally{await browser.close();}
