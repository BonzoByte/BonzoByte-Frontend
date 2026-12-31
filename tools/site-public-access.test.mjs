import test from 'node:test';
import assert from 'node:assert/strict';
import { next, rewrite } from '@vercel/functions';
import { createBetaProxy } from '../server/beta-proxy.mjs';
import { searchPages, searchEntry, archiveEntry } from '../server/public-search-pages.mjs';
import { publicShell } from './build-public-search-entries.mjs';
import { readFileSync } from 'node:fs';

const origin = 'https://bonzobyte.com', backend = 'https://bonzobyte-backend.onrender.com';
const settings = { APP_STAGE: 'beta', BETA_PUBLIC_ORIGIN: origin, BETA_BACKEND_ORIGIN: backend, SITE_ACCESS_MODE: 'public' };
const req = (path, method = 'GET', headers = {}) => new Request(origin + path, { method, headers });
const handler = (override = {}) => createBetaProxy({ settings: { ...settings, ...override }, next, rewrite,
    fetcher() { assert.fail('public browsing must not fetch a beta session'); } });

test('public archives permit indexing without copying arbitrary query parameters into canonical links', async () => {
    const shell = readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
    for (const [path,kind,canonical] of [
        ['/matches/id/1937041?view=details&utm_source=link','match','/matches/id/1937041'],
        ['/matches/827620822','match',null],
        ['/players/matches/786013?lang=hr','player','/players/matches/786013'],
        ['/tournaments/matches/235314','tournament','/tournaments/matches/235314'],
        ['/matches?day=2026-12-30&fbclid=abc','day','/matches?day=2026-12-30']
    ]) {
        assert.doesNotMatch(publicShell(shell,kind),/noindex|nofollow|rel="canonical"/i);
        for (const method of ['GET','HEAD']) {
            const r = await handler()(req(path,method));
            assert.equal(r.headers.get('x-middleware-rewrite'),origin+archiveEntry(kind));
            assert.equal(r.headers.get('x-robots-tag'),'index, follow');
            assert.equal(r.headers.get('link'),canonical ? '<'+origin+canonical+'>; rel="canonical"' : null);
        }
    }
    for(const path of ['/matches?day=2026-02-29','/matches?day=2026-12-31&token=x','/matches/id/9007199254740992',
        '/matches/id/44?view=discussion','/matches/id/1?view=details&view=private','/players/matches/21?email=x','/site-insights','/favourites','/auth/callback']) {
        assert.match((await handler()(req(path))).headers.get('x-robots-tag'),/noindex/,path);
    }
    const slash = await handler()(req('/matches/?lang=en'));
    assert.equal(slash.status,308);
    assert.equal(slash.headers.get('location'),'/matches?lang=en');
    assert.equal((await handler()(req('/matches?lang=en'))).headers.get('x-middleware-rewrite'),origin+searchEntry('/matches'));
});

test('public pages, deep links and assets open without a code or cookie', async () => {
    for (const p of ['/?ref=example', '/main.js', '/assets/i18n/en.json']) {
        const response = await handler()(req(p));
        assert.equal(response.headers.get('x-middleware-next'), '1');
        assert.equal(response.headers.get('location'), null);
        assert.match(response.headers.get('cache-control'), /no-store/);
    }
});

test('canonical public pages serve the same app to guests and crawlers, with per-page metadata', async () => {
    const shell = readFileSync(new URL('../src/index.html',import.meta.url),'utf8');
    for(const [p,[title]] of searchPages){
        const html=publicShell(shell,p);
        assert.equal(html.includes('BonzoByte Tennis for Android — version 0.2.3'),p==='/privacy-policy');
        assert.ok(html.includes('rel="canonical" href="'+origin+p+'"'));
        assert.ok(html.includes('<h1>'+title+'</h1>')); assert.doesNotMatch(html,/noindex/i);
        for(const [method,query,ua] of [['GET','','BonzoByte test'],['HEAD','?utm_source=news','Googlebot']]){
            const r=await handler()(req(p+query,method,{'user-agent':ua}));
            assert.equal(r.headers.get('x-middleware-rewrite'),origin+searchEntry(p));
            assert.equal(r.headers.get('x-robots-tag'),'index, follow'); assert.match(r.headers.get('cache-control'),/no-store/);
        }
    }
    assert.match(shell,/noindex, nofollow/);
    for(const p of ['/players?token=test','/matches?date=2003-01-01','/players/compare?email=test','/search-entries/matches.html','/login','/reset-password','/predictions','/android']){
        assert.match((await handler()(req(p))).headers.get('x-robots-tag'),/noindex/);
    }
    assert.equal((await handler({SITE_ACCESS_MODE:'invited'})(req('/matches'))).status,303);
});
test('public entry redirects directly to Matches without losing campaign parameters or looping', async () => {
    for (const query of ['', '?utm_source=mail&utm_medium=a%20b&fbclid=1', '?gclid=2']) {
        for (const method of ['GET','HEAD']) {
            const response = await handler()(req('/'+query,method,{'accept-language':'hr-HR'}));
            assert.equal(response.status,307);
            assert.equal(response.headers.get('location'),'/matches'+query);
            assert.match(response.headers.get('cache-control'), /no-store/);
            assert.equal(await response.text(),'');
            const grid = await handler()(req(response.headers.get('location'),method));
            assert.equal(grid.headers.get('location'),null);
            assert.equal(grid.headers.get('x-middleware-rewrite'),origin+searchEntry('/matches'));
        }
    }
});

test('the language links keep the daily desk and reading guide accessible in static HTML', async () => {
    for (const [p,language,expected] of [['/?lang=en','hr','en'],['/?lang=hr','en','hr'],['/?lang=hr&utm_source=google','en','hr'],['/?lang=auto','hr-HR, en;q=0.8','hr']]) {
        const response=await handler()(req(p,'GET',{'accept-language':language}));
        assert.equal(response.status,200);
        assert.equal(response.headers.get('content-language'),expected);
        assert.equal(response.headers.get('x-robots-tag'),'index, follow');
        const html=await response.text(); assert.ok(html.includes('rel="canonical" href="'+origin+'/?lang='+expected+'"'));
        for(const s of ['href="/tennis-today"','href="#kako-citati-prognozu"','id="kako-citati-prognozu"','href="/matches"',expected==='hr'?'Današnji mečevi':'Today’s matches',expected==='hr'?'Kako čitati prognozu':'How to read a prediction']) assert.ok(html.includes(s),s);
    }
    const head=await handler()(req('/?lang=en','HEAD'));assert.equal(head.headers.get('x-robots-tag'),'index, follow');assert.equal(await head.text(),'');
    assert.match((await handler()(req('/?token=test'))).headers.get('x-robots-tag'),/noindex/);
    assert.equal((await handler()(req('/','POST',{origin}))).status,405);
});
test('public API/OAuth/photo requests keep the exact same backend and query', async () => {
    for (const p of ['/api/archives/daily/20261110', '/api/auth/google', '/api/auth/google/callback?error=access_denied', '/uploads/avatars/fixture.webp']) {
        const response = await handler()(req(p));
        assert.equal(response.headers.get('x-middleware-rewrite'), backend + p);
    }
});
test('public mode still rejects cross-origin writes and aliases', async () => {
    for (const method of ['POST', 'PATCH', 'DELETE', 'PUT']) {
        for (const bad of ['', 'null', 'https://evil.invalid'])
            assert.equal((await handler()(req('/api/users/updateUserProfile', method, { origin: bad }))).status, 403);
        const response = await handler()(req('/api/users/updateUserProfile', method, { origin }));
        assert.equal(response.headers.get('x-middleware-rewrite'), backend + '/api/users/updateUserProfile');
    }
    assert.equal((await handler()(new Request('https://old.vercel.app/'))).status, 404);
});
test('old beta links redirect internally and code requests no longer send mail', async () => {
    for (const p of ['/beta', '/beta/request', '/beta/verify', '/beta/logout']) {
        const response = await handler()(req(p + '?next=https://evil.invalid'));
        assert.equal(response.status, 303); assert.equal(response.headers.get('location'), '/');
        assert.equal((await handler()(req(p, 'POST', { origin }))).status, 410);
    }
});
test('missing public opt-in retains invite-only mode; invalid settings fail closed', async () => {
    const denied = await handler({ SITE_ACCESS_MODE: undefined })(req('/'));
    assert.equal(denied.status, 303); assert.equal(denied.headers.get('location'), '/beta');
    for (const SITE_ACCESS_MODE of ['', 'PUBLIC', 'true', 'invalid'])
        assert.equal((await handler({ SITE_ACCESS_MODE })(req('/'))).status, 503);
    for (const override of [{ APP_STAGE: 'development' }, { BETA_BACKEND_ORIGIN: 'http://bad.invalid' }, { BETA_PUBLIC_ORIGIN: undefined }])
        assert.equal((await handler(override)(req('/'))).status, 503);
});
