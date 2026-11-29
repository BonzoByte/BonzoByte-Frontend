// --preflight checks the local page and headers without a browser, network or APK.
// The download check emulates a guest phone, not Android's installer. --candidate
// substitutes only the local landing page; the APK still comes from the public site.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
const origin = 'https://bonzobyte.com';
const url = origin + '/android', filename = 'BonzoByte-0.2.3-7.apk';
const apkPath = '/downloads/' + filename;
const qrName = filename.replace(/\.apk$/, '-QR.png');
const qrPath = '/downloads/' + qrName;
const landingPage = new URL('../public/android.html', import.meta.url);
const apkHeaders = {
    'content-type': 'application/vnd.android.package-archive',
    'content-disposition': `attachment; filename="${filename}"`,
    'x-content-type-options': 'nosniff'
};
if (process.argv.includes('--preflight')) {
    const html = await readFile(landingPage, 'utf8');
    const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
    const link = html.match(/<a\b[^>]*>Preuzmi APK<\/a>/)?.[0];
    assert.ok(link?.includes(`href="${apkPath}"`) && link.includes(`download="${filename}"`), 'Wrong APK link');
    assert.ok(html.includes(`src="${qrPath}"`), 'Wrong release QR image');
    assert.equal(config.rewrites.find(rule => rule.source === '/android')?.destination, '/android.html');
    const rule = config.headers.find(rule => rule.source === apkPath);
    assert.ok(rule, 'Missing versioned APK headers');
    const headers = Object.fromEntries(rule.headers.map(h => [h.key.toLowerCase(), h.value]));
    for (const [key, value] of Object.entries(apkHeaders)) assert.equal(headers[key], value, key);
    console.log(`Local page and headers OK: ${filename}. APK and public download not checked.`);
    process.exit(0);
}
const expected = await readFile(new URL('../public/downloads/' + filename, import.meta.url));
const { chromium, devices } = createRequire(import.meta.url)(process.env.BB_PLAYWRIGHT || 'playwright-core');
const browser = await chromium.launch({ executablePath: process.env.BB_BROWSER || undefined });
try {
    const context = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 800 },
        locale: 'hr-HR', javaScriptEnabled: false });
    const page = await context.newPage();
    if (process.argv.includes('--candidate')) await page.route(url, route => route.fulfill({
        path: fileURLToPath(landingPage), contentType: 'text/html; charset=utf-8'
    }));
    const response = await page.goto(url);
    assert.equal(response.status(), 200);
    assert.equal(await page.locator(`img[src="${qrPath}"]`).count(), 1);
    const qrResponse = await context.request.get(origin + qrPath, { maxRedirects: 0 });
    assert.equal(qrResponse.status(), 200);
    assert.match(qrResponse.headers()['content-type'], /^image\/png\b/i);
    assert.ok((await qrResponse.body()).equals(await readFile(new URL('../public/downloads/' + qrName, import.meta.url))), 'Deployed QR differs from the release QR');
    const button = page.getByRole('link', { name: 'Preuzmi APK', exact: true });
    const rect = await button.boundingBox();
    assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= 360 && rect.height >= 48);
    const head = await context.request.head(origin + apkPath, { maxRedirects: 0 });
    assert.equal(head.status(), 200);
    for (const [key, value] of Object.entries(apkHeaders)) assert.equal(head.headers()[key], value, key);
    const [download] = await Promise.all([page.waitForEvent('download'), button.tap()]);
    assert.equal(download.suggestedFilename(), filename);
    assert.equal(download.url(), origin + apkPath);
    assert.equal(await download.failure(), null);
    const bytes = await readFile(await download.path());
    assert.ok(bytes.equals(expected));
    console.log(JSON.stringify({ guest: true, emulatedPhone: true, filename, bytes: bytes.length,
        sha256: createHash('sha256').update(bytes).digest('hex') }));
} finally { await browser.close(); }
