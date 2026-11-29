// One historical guest regression, not a policy for pending rows on other days.
// --snapshot prints the live DOM without requiring the grid fix to be present.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.BB_PLAYWRIGHT || 'playwright-core');
const origin = 'https://bonzobyte.com', date = '28/11/2026', input = 'input.date-dmy:not(.topbar-search)';
const browser = await chromium.launch({ headless: true, executablePath: process.env.BB_BROWSER || undefined });
try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 },
        locale: 'en-GB', timezoneId: 'Europe/Zagreb', serviceWorkers: 'block' });
    await context.route('**/*', route => {
        const r = route.request();
        const read = ['GET','HEAD','OPTIONS'].includes(r.method()) ||
            (r.method() === 'POST' && r.url() === origin + '/api/discussions/matches/counts');
        return read ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    await page.goto(origin + '/matches', { waitUntil: 'domcontentloaded' });
    const box = page.locator(input);
    await box.waitFor();
    const reject = page.getByRole('button', { name: 'Reject all optional', exact: true });
    if (await reject.isVisible()) await reject.click();
    await box.fill(date);
    await box.press('Enter');
    await page.waitForFunction(day => {
        const rows = [...document.querySelectorAll('.tournament-group tr[data-match-id] .match-date-cell')];
        return rows.length && rows.every(cell => cell.innerText.trim().split(/\s+/)[0] === day);
    }, date);
    assert.equal(await box.inputValue(), date);

    async function group(title, tour) {
        const section = page.locator('.tournament-group')
            .filter({ has: page.getByRole('button', { name: title, exact: true }) })
            .filter({ has: page.locator('.tournament-group__meta').getByText(tour, { exact: true }) });
        await section.waitFor();
        return section.evaluate(el => {
            const text = (node, selector) => node.querySelector(selector)?.innerText.trim() || '';
            return {
                percent: text(el, '.tournament-group__accuracy strong'), ratio: text(el, '.tournament-group__accuracy small'),
                awaiting: text(el, '.tournament-group__awaiting'), header: text(el, '.tournament-group__header'),
                rows: [...el.querySelectorAll('tr[data-match-id]')].map(r => ({
                    id: r.dataset.matchId, players: text(r, '.matchup-cell').split('\n').filter(Boolean),
                    pick: text(r, '.prediction-cell__player'), outcome: text(r, '.prediction-cell__outcome').toLowerCase(),
                    score: text(r, '.match-result-cell__summary'), sets: text(r, '.match-result-cell__sets')
                }))
            };
        });
    }
    const wta = await group('Asia UTR Pro Tennis Series (WLD)', 'WTA');
    const ankara = await group('Ankara (TUR)', 'ATP'), antalya = await group('Antalya (TUR)', 'ATP');
    console.log(JSON.stringify({ date, asiaWta: wta, ankaraAtp: ankara.ratio, antalyaAtp: antalya.ratio }, null, 2));
    assert.deepEqual([ankara.percent, ankara.ratio, antalya.percent, antalya.ratio], ['0.0%', '0/2', '100.0%', '2/2']);
    if (!process.argv.includes('--snapshot')) {
        assert.deepEqual([wta.percent, wta.ratio, wta.rows.length], ['0.0%', '0/1', 6]);
        assert.match(wta.header, /\b6 matches\b/i);
        assert.match(wta.awaiting, /Awaiting result:\s*3\b/i);
        assert.deepEqual(wta.rows.map(r => r.outcome).sort(), ['miss','not scored','not scored','pending','pending','pending']);
        const dunne = wta.rows.find(r => r.id === '827566083');
        assert.ok(dunne, 'McPhee–Dunne fixture missing');
        assert.equal(dunne.outcome, 'miss');
        assert.match(dunne.pick, /\bDunne\b/i);
        const firstWon = dunne.score === '2:0';
        assert.ok(firstWon || dunne.score === '0:2');
        assert.match(dunne.players[firstWon ? 0 : 1], /\bMcphee\b/i);
        assert.match(dunne.players[firstWon ? 1 : 0], /\bDunne\b/i);
        assert.equal(dunne.sets, firstWon ? '6:0 6:0' : '0:6 0:6');
        console.log('PASS: historical header, six row grades, McPhee–Dunne score and ATP controls.');
    }
} finally { await browser.close(); }
