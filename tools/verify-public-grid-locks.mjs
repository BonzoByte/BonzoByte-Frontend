// Read-only live check. Supply the Playwright module and a Chromium executable.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const [modulePath, executablePath] = process.argv.slice(2);
const {chromium} = await import(pathToFileURL(modulePath));
const browser = await chromium.launch({executablePath, headless:true});
try {
  for (const width of [1440,390]) {
    const context = await browser.newContext({viewport:{width,height:900},locale:'en-GB',
      timezoneId:'Europe/Zagreb',serviceWorkers:'block'});
    try {
      const page = await context.newPage(), errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      await page.goto('https://bonzobyte.com/matches',{waitUntil:'domcontentloaded'});
      const rows=page.locator('tr[data-match-id]');
      const locked=rows.filter({has:page.locator('.details-cell .details-icon-btn--locked')});
      const publicForecast=rows.filter({has:page.locator('.details-cell button:not(.details-icon-btn--locked)')})
        .filter({has:page.locator('.prediction-cell__topline')});
      await locked.first().waitFor({timeout:85000});
      await publicForecast.first().waitFor({timeout:40000});
      const result=await locked.evaluateAll(list=>list.map(row=>{
        const cells=[...row.querySelectorAll('.market-odds-cell,.prediction-cell,.details-cell')];
        return {id:row.dataset.matchId,threeLocks:cells.length===3 && cells.every(c=>
          c.textContent.trim()==='🔒' && !!c.querySelector('button[aria-label]')),
          noHints:!row.querySelector('.prediction-cell__bar,.prediction-cell__topline,.predicted-player-cell,.market-odds-cell__values')};
      }));
      assert.ok(result.length>0 && result.every(r=>r.threeLocks && r.noHints),JSON.stringify(result.slice(0,4)));
      assert.ok(await publicForecast.first().locator('.market-odds-cell__integer').count()===2);
      const consent=page.getByRole('button',{name:/Reject all optional/i}).first();
      if(await consent.isVisible()) await consent.click();
      await locked.first().locator('.prediction-cell button').click();
      await page.locator('.bb-error-title').filter({hasText:/lock/i}).waitFor({timeout:20000});
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({width,lockedRowsChecked:result.length,lockedExample:result[0].id,
        unlockedExample:await publicForecast.first().getAttribute('data-match-id'),lockedDialog:true}));
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
