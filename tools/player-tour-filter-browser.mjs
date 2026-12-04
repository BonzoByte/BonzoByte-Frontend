// node tools/player-tour-filter-browser.mjs [base URL]
// No URL: serve this checkout's built browser files inside Playwright only.
// With a URL: use its actual app/assets. Only the two player index reads are fixtures.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {brotliCompressSync} from 'node:zlib';

const require = createRequire(import.meta.url);
const bundled = path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const pw = process.env.PLAYWRIGHT_MODULE || (existsSync(bundled) ? bundled : 'playwright');
const {chromium, expect} = require(createRequire(require.resolve(pw)).resolve('playwright/test'));
const chrome = process.env.CHROME_PATH || [process.env.ProgramFiles, process.env['ProgramFiles(x86)']]
  .filter(Boolean).map(p => path.join(p, 'Google/Chrome/Application/chrome.exe')).find(existsSync);
const offline = !process.argv[2], origin = new URL(process.argv[2] || 'http://localhost').origin;
const dist = fileURLToPath(new URL('../dist/frontend/browser/', import.meta.url));
if (offline) assert.ok(existsSync(path.join(dist, 'index.html')), 'Build first: npm run build:beta');
const fixture = Array.from({length:244}, (_, i) => ({
  playerTPId:10001+i, playerName:(i%5 ? 'Seed ' : 'Other ')+String(i).padStart(3,'0'),
  ...(i<243 ? {tournamentTypeId:i<125 ? 1 : i<242 ? 2 : 0} : {}),
  countryISO3:i%4 ? 'CRO' : 'ITA', countryFull:i%4 ? 'Croatia' : 'Italy', countryISO2:i%4 ? 'HR' : 'IT'
}));
const archive = brotliCompressSync(JSON.stringify(fixture));
const browser = await chromium.launch({executablePath:chrome, headless:true});
try {
  for (const width of [1440,390]) {
    const mobile = width === 390;
    const context = await browser.newContext({viewport:{width,height:mobile?844:900}, isMobile:mobile,
      hasTouch:mobile, locale:'en-GB', serviceWorkers:'block', reducedMotion:'reduce'});
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      if (offline) await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        const name = url.pathname === '/players' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
        const file = path.resolve(dist, name);
        if (!name || !file.startsWith(dist) || !existsSync(file)) return route.fulfill({status:404,body:''});
        return route.fulfill({path:file});
      });
      await page.route(origin+'/api/archives/players/manifest', r => r.fulfill({json:{players:{url:'tour-test.br',version:'tour-test'}}}));
      await page.route(origin+'/api/archives/players/index/tour-test.br', r => r.fulfill({body:archive,contentType:'application/octet-stream'}));
      const reject = page.getByRole('button',{name:/reject all optional/i});
      await page.addLocatorHandler(reject, () => reject.click(), {times:1});
      await page.goto(origin+'/players',{waitUntil:'domcontentloaded'});
      const app = page.locator('app-players'), group = app.locator('.players-tour-switch');
      const button = name => group.getByRole('button',{name,exact:true});
      const pager = app.locator('.pagination-center-wrapper'), size = app.locator('.catalog-page-size select');
      const search = app.locator('.topbar-search'), header = app.locator('th.col-player');
      const advanced = () => app.locator('.topbar-right-tools button').filter({has:page.locator('img.icon-filter')}).click();
      const modal = page.locator('app-player-filter-modal'), tour = modal.locator('#player-filter-tour');
      const country = modal.locator('select[aria-label]'), apply = () => modal.getByRole('button',{name:'Apply',exact:true}).click();
      const pageSize = mobile ? 100 : 50;
      async function check(name, {q='',cro=false,sorted=false,p=1}={}) {
        const wanted = fixture.filter(r => (name==='All' || r.tournamentTypeId===(name==='ATP'?1:2)) &&
          (!cro || r.countryISO3==='CRO') && r.playerName.toLowerCase().includes(q));
        if (sorted) wanted.sort((a,b)=>a.playerName.localeCompare(b.playerName));
        const start = (p-1)*pageSize, end = Math.min(start+pageSize,wanted.length);
        await expect(group.locator('[aria-pressed=true]')).toHaveText(name);
        await expect(pager.locator('input')).toHaveValue(String(p));
        await expect(app.locator('.catalog-result-meta > span')).toHaveText(`${start+1}–${end} of ${wanted.length}`);
        await expect(app.locator('tbody td.col-player .clickable-text')).toHaveText(
          wanted.slice(start,end).map(r=>r.playerName+' ('+r.countryISO3+')'));
        await expect(search).toHaveValue(q);
        await expect(size.locator('option:checked')).toHaveText(String(pageSize));
        if (sorted) await expect(header).toContainText('↑');
      }
      await expect(button('All')).toBeEnabled({timeout:20000});
      for (const name of ['All','ATP','WTA']) await expect(button(name)).toBeInViewport({ratio:1});
      const bar = app.locator('.date-nav-sticky');
      const [switchBox, pagerBox, toolsBox, totalBox] = await Promise.all(
        [group,pager,bar.locator('.topbar-right-tools'),bar.locator('.catalog-result-meta')].map(el=>el.boundingBox()));
      const overlapsY = (a,b) => Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y);
      assert.ok(switchBox && pagerBox && toolsBox, width+'px: toolbar controls missing');
      const layout = JSON.stringify({width,switchBox,pagerBox,toolsBox,totalBox});
      assert.ok(switchBox.x+switchBox.width<=pagerBox.x+1 && overlapsY(switchBox,pagerBox),
        'Expected tour switch left of pagination on the same row: '+layout);
      if (mobile) assert.ok(toolsBox.y>=switchBox.y+switchBox.height-1,'Expected search below tour switch: '+layout);
      else assert.ok(totalBox && totalBox.x+totalBox.width<=switchBox.x+1 && overlapsY(totalBox,switchBox),
        'Expected tour switch immediately after result count and row size: '+layout);
      console.log(width+'px toolbar: switch x='+Math.round(switchBox.x)+', y='+Math.round(switchBox.y)+
        '; pagination x='+Math.round(pagerBox.x)+'; total '+(totalBox?'visible':'hidden')+'.');
      if (!mobile) await size.selectOption({label:'50'});
      await check('All');
      for (const name of ['ATP','WTA','All']) { await button(name).click(); await check(name); }
      await header.click();
      await pager.locator('button').last().click();
      await check('All',{sorted:true,p:2});
      await search.fill('seed');
      await check('All',{q:'seed',sorted:true}); // Search resets page without changing sort or size.
      await button('WTA').click();
      await advanced(); await expect(tour).toHaveValue('wta');
      await tour.selectOption('all'); await country.selectOption('CRO'); await apply();
      const narrowed = {q:'seed',cro:true,sorted:true};
      await check('All',narrowed);
      await pager.locator('button').last().click(); await check('All',{...narrowed,p:2});
      for (const name of ['ATP','WTA','All']) { await button(name).click(); await check(name,narrowed); }
      await advanced(); await expect(country).toHaveValue('CRO'); await tour.selectOption('wta'); await apply();
      await check('WTA',narrowed);
      await advanced(); await modal.getByRole('button',{name:'Reset',exact:true}).click();
      await check('All',{q:'seed',sorted:true});
      console.log('PASS '+width+'px /players: All 244, ATP 125, WTA 117; search, paging, sort, page size and advanced filters.');
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
