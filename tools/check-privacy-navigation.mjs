// Guest browser regression. Pass an optional compiled Angular browser directory to test before deployment.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const {chromium, devices} = createRequire(import.meta.url)(process.env.BB_PLAYWRIGHT || 'playwright-core');
const origin = 'https://bonzobyte.com', dist = process.argv[2] && path.resolve(process.argv[2]);
if (dist) assert.ok(fs.existsSync(path.join(dist, 'index.html')));
const browser = await chromium.launch({executablePath: process.env.BB_BROWSER || undefined});
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      ...(mobile ? devices['Pixel 7'] : {}), viewport: mobile ? {width:360,height:768} : {width:1280,height:800},
      locale:'en-GB', serviceWorkers:'block'
    });
    const page = await context.newPage();
    if (dist) await page.route(origin + '/**', route => {
      const url = new URL(route.request().url());
      const name = route.request().isNavigationRequest() ? '/index.html' : decodeURIComponent(url.pathname);
      const file = path.resolve(dist, '.' + name);
      if (route.request().method() === 'GET' && file.startsWith(dist + path.sep) && fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
        return route.fulfill({path:file});
      }
      return route.continue();
    });
    await page.goto(origin + '/matches', {waitUntil:'domcontentloaded'});
    const footer = page.locator('.footer-links');
    const settings = footer.getByRole('button', {name:'Privacy settings', exact:true});
    const modal = page.locator('.bb-modal--privacy');
    const stored = () => page.evaluate(() => localStorage.getItem('bonzobyte.privacy.v1'));
    await settings.waitFor();
    assert.equal(await footer.getByRole('link', {name:'Privacy notice'}).count(), 0);
    const initial = await stored();
    assert.equal(initial, null);
    await settings.click();
    assert.equal(await modal.getByRole('link', {name:'Open the privacy policy in a new tab'}).getAttribute('href'), '/privacy-policy');
    const details = modal.locator('details');
    assert.equal(await details.evaluate(el => el.open), false);
    await modal.locator('[name=popularity]').check(); // deliberately unsaved
    await details.locator('summary').click();
    await details.getByRole('link', {name:'Cloudflare'}).scrollIntoViewIfNeeded();
    const close = modal.getByRole('button', {name:'Close',exact:true});
    assert.ok(await close.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.width >= 44 && r.height >= 44 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }), 'Close stays visible and reachable after scrolling');
    await close.click();
    await modal.waitFor({state:'hidden'});
    assert.equal(page.url(), origin + '/matches');
    assert.equal(await stored(), initial);
    await settings.click();
    assert.equal(await modal.locator('[name=popularity]').isChecked(), false);
    assert.equal(await details.evaluate(el => el.open), false);
    await page.keyboard.press('Escape');
    await modal.waitFor({state:'hidden'});
    assert.equal(await stored(), initial);
    await page.goto(origin + '/privacy-policy', {waitUntil:'domcontentloaded'});
    await page.getByRole('heading', {name:'Privacy notice',exact:true}).waitFor();
    await page.getByRole('heading', {name:'BonzoByte Tennis for Android — version 0.2.3',exact:true}).waitFor();
    await page.getByRole('link', {name:'Close', exact:true}).click();
    await page.waitForURL(origin + '/matches');
    assert.equal(await stored(), initial);
    console.log((mobile ? 'Mobile' : 'Desktop') + ': single footer entry; full notice; × and Escape; unchanged consent; old link exits to matches.');
    await context.close();
  }
} finally { await browser.close(); }
