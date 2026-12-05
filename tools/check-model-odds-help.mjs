// Guest sees the real public filter. For profile UI, supply an isolated browser-only
// fixture: no signed-in requests, writes, or real account data touch the server.
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,headless:true});
const url=new URL(process.argv[2] || 'https://bonzobyte.com/matches');
const expected={
  hr:['2,50','Mijenja se samo zapis','1,50','66,67','200 jedinica uloga','100 jedinica čiste dobiti'],
  en:['2.50','Only the notation changes','1.50','66.67','200 units','100 units of profit']
};
try {
  for(const [language,profile] of [['hr',false],['en',true]]){
    const ctx=await browser.newContext({locale:language,hasTouch:true,viewport:{width:1360,height:840},serviceWorkers:'block'});
    await ctx.addInitScript(({language,profile})=>{
      localStorage.setItem('bonzobyte.ui.language.v1',language);
      if(profile) sessionStorage.setItem('token','ui-fixture-only');
    },{language,profile});
    const user={_id:'000000000000000000000001',name:'UI Fixture',nickname:'UI Fixture',isVerified:true,isUser:true,modelOddsFormat:'american'};
    if(profile) await ctx.route('**/*',async r=>{
      const req=r.request(), u=new URL(req.url());
      if(u.origin!==url.origin || req.method()!=='GET')return r.abort();
      if(u.pathname==='/api/auth/me')return r.fulfill({json:user});
      if(u.pathname.startsWith('/api/'))return r.fulfill({json:[]});
      if(req.headers().authorization)return r.abort();
      return r.continue();
    });
    const page=await ctx.newPage(); await page.goto(url.href,{waitUntil:'domcontentloaded'});
    if(profile){
      await page.locator('.user-meta').first().click();
      await page.locator('app-user-modal button[id$="-tab-display"]').click();
    }else{
      await page.locator('button').filter({has:page.locator('img.icon-filter')}).click({timeout:60000});
    }
    const modal=page.locator(profile?'app-user-modal':'app-match-filter-modal');
    const help=modal.locator('app-model-odds-format-help');
    const button=help.getByRole('button'), panel=help.locator('.examples');
    const select=modal.locator(profile?'select[formControlName="modelOddsFormat"]':'#match-filter-model-odds');
    const before=await select.inputValue();
    assert.equal(before,profile?'american':'decimal');
    assert.equal(await button.getAttribute('aria-controls'),await panel.getAttribute('id'));
    assert.equal(await panel.isVisible(),false);
    await button.focus(); await button.press('Enter');
    assert.equal(await button.getAttribute('aria-expanded'),'true');
    const copy=await panel.innerText();
    assert.ok(copy.includes(expected[language][0]+' = 3/2 = +150') && copy.includes(expected[language][1]) && copy.includes('40'),copy);
    const positive=await panel.locator('p').first().innerText();
    assert.ok(positive.includes(language==='hr'
      ? 'ako igrač pobijedi, ulog od 100 jedinica donio 150 jedinica čiste dobiti'
      : 'a stake of 100 units would earn 150 units of profit if the player wins'),positive);
    const favourite=await panel.locator('p').nth(1).innerText();
    assert.ok(favourite.includes(expected[language][2]+' = 1/2 = −200') && expected[language].slice(3).every(s=>favourite.includes(s)),favourite);
    await button.press('Escape');
    assert.equal(await panel.isVisible(),false); assert.equal(await select.isVisible(),true);
    await button.tap(); assert.equal(await panel.isVisible(),true);
    await button.click(); assert.equal(await panel.isVisible(),false);
    assert.equal(await select.inputValue(),before);
    console.log(language,profile?'profile (isolated fixture)':'guest filter',copy);
    await ctx.close();
  }
}finally{await browser.close();}
