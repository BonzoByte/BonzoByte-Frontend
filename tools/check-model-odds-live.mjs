// Only this disposable guest session changes. No credentials or server writes.
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,headless:true});
try {
  const page=await browser.newPage({locale:'en-US',timezoneId:'Europe/Zagreb',serviceWorkers:'block',viewport:{width:1440,height:950}});
  const url=process.argv[2]; assert.ok(url,'Pass a Matches URL with published match details.');
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const sample=page.locator('tr[data-match-id]').filter({has:page.locator('.market-odds-cell__fraction')}).first();
  await sample.waitFor({timeout:60000});
  const id=await sample.getAttribute('data-match-id');
  const row=page.locator('tr[data-match-id="'+id+'"]').first(), prices=row.locator('.market-odds-cell__integer');
  const label=await row.locator('.matchup-cell').innerText(), prediction=await row.locator('.prediction-cell__topline').innerText();
  const decimal=await row.locator('.market-odds-cell__values').innerText();
  const open=()=>page.locator('button').filter({has:page.locator('img.icon-filter')}).click();
  const select=page.locator('#match-filter-model-odds');
  let american;
  for(const [from,to] of [['decimal','fractional'],['fractional','american']]){
    await open(); assert.equal(await select.inputValue(),from);
    await select.selectOption(to); await page.locator('app-match-filter-modal').getByRole('button',{name:'Apply',exact:true}).click();
    await select.waitFor({state:'hidden'}); await row.locator('.market-odds-cell__unsplit').waitFor();
    const displayed=await prices.allTextContents();
    assert.equal(displayed.length,2);
    assert.ok(displayed.every(s=>(to==='fractional'?/^\d+\/\d+$/:/^[+−]\d+$/).test(s.trim())),displayed.join(', '));
    assert.equal(await row.locator('.prediction-cell__topline').innerText(),prediction);
    console.log(to,displayed.join(' | ')); if(to==='american')american=displayed;
  }
  await page.reload({waitUntil:'domcontentloaded'}); await row.locator('.market-odds-cell__unsplit').waitFor({timeout:60000});
  assert.deepEqual(await prices.allTextContents(),american);
  await row.locator('button.details-icon-btn:not(.details-icon-btn--locked)').last().click();
  const tabs=page.locator('app-match-details-modal .bb-tabs:visible').first(); await tabs.waitFor({timeout:30000});
  assert.equal(await tabs.getByRole('button',{name:'Odds',exact:true}).count(),0);
  const middle=page.locator('app-match-details-modal .bb-comp-mid:visible').filter({hasText:/^Model odds$/}).first();
  await middle.waitFor({timeout:45000});
  const modelPair=await middle.evaluate(n=>[n.previousElementSibling.textContent.trim(),n.nextElementSibling.textContent.trim()]);
  assert.ok(modelPair.every(s=>/^[+−]\d+$/.test(s)),modelPair.join(', '));
  console.log('Verified',id,label.replaceAll('\n',' / '),prediction.replaceAll('\n',' '),'decimal:',decimal.replaceAll('\n',''), 'detail:',modelPair.join(' | '));
}finally{await browser.close();}
