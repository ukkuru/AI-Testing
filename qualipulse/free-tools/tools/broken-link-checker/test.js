const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const URL_ = 'file://' + path.resolve(__dirname, '../../out/broken-link-checker.preview.html');
let fails = 0;
function ok(c, m) { if (!c) { fails++; console.log('FAIL: ' + m); } else console.log('ok: ' + m); }

function fixture50(opts = {}) {
  const wp = opts.wp !== false;
  let h = '<!doctype html><html><head><title>Fixture</title>' + (wp ? '<meta name="generator" content="WordPress 6.5"><link rel="stylesheet" href="/wp-content/themes/x/style.css">' : '') + (opts.base ? '<base href="' + opts.base + '">' : '') + '</head><body>';
  for (let i = 1; i <= 20; i++) h += `<a href="/page-${i}/">Internal ${i}</a>`;
  for (let i = 1; i <= 12; i++) h += `<a href="https://ext${i}.example.net/x">External ${i}</a>`;
  h += '<a href="/gone-1/">=HYPERLINK("http://evil","click")</a>';
  h += '<a href="/gone-2/">+cmd|x</a>';
  h += '<a href="https://ext.example.net/gone-3">@SUM(1)</a>';
  h += '<a href="/moved-1/">Old pricing</a>';
  h += '<a href="https://ext.example.net/moved-2">Moved ext</a>';
  h += '<a href="https://ext.example.net/forbidden">Blocked site</a>';
  h += '<a href="https://ext.example.net/err">Server broken</a>';
  h += '<a href="https://ext.example.net/dead">Dead host</a>';
  h += '<a href="/page-1/">Duplicate of one</a>';
  h += '<a href="#top">Fragment only</a>';
  h += '<a href="mailto:a@b.com">Mail</a><a href="tel:+1555">Call</a><a href="javascript:void(0)">JS</a>';
  h += '<a href="//cdn.example.org/proto">Proto relative</a>';
  h += '<a href="/with space/">Spaces</a>';
  h += '<a href="https://www.example.com/www">Same site www</a>';
  h += '<a href="https://blog.example.com/sub">Subdomain</a>';
  h += '<a href="https://bücher.example/seite">Unicode host</a>';
  h += '<img src="/img/a.png" alt="Logo"><img src="data:image/png;base64,AAA">';
  h += '</body></html>';
  return h;
}
function manyLinks(n) { let h = '<html><body>'; for (let i = 0; i < n; i++) h += (i % 2 ? `<a href="https://x${i}.example.net/">E${i}</a>` : `<a href="/i${i}/">I${i}</a>`); return h + '</body></html>'; }

function makeRoutes(page, cfg) {
  const calls = { fetch: 0, status: 0, urls: [] };
  page.route('**/wp-json/qpc/v1/*', async route => {
    const name = route.request().url().split('/').pop();
    const body = JSON.parse(route.request().postData() || '{}');
    if (cfg.delayAll) await new Promise(r => setTimeout(r, cfg.delayAll));
    if (name === 'fetch') {
      calls.fetch++;
      calls.lastFetch = body;
      if (cfg.fetchAbort) return route.abort();
      if (cfg.fetchRaw !== undefined) return route.fulfill({ status: cfg.fetchStatusHttp || 200, contentType: 'text/html', body: cfg.fetchRaw });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(cfg.fetch) });
    }
    calls.status++;
    if (cfg.statusDelay) await new Promise(r => setTimeout(r, cfg.statusDelay));
    const nth = calls.status;
    if (cfg.statusFail && cfg.statusFail[nth]) {
      const f = cfg.statusFail[nth];
      return route.fulfill({ status: f.http, contentType: f.json === false ? 'text/html' : 'application/json', body: f.json === false ? '<html>oops</html>' : JSON.stringify({ code: f.code || 'x', message: f.message, data: { status: f.http } }) });
    }
    calls.urls.push(...body.urls);
    const results = body.urls.map(u => {
      if (u.includes('/gone')) return { url: u, status: 404 };
      if (u.includes('/moved-1')) return { url: u, status: 301, location: 'https://example.com/new-pricing/' };
      if (u.includes('/moved')) return { url: u, status: 302, location: 'https://example.com/elsewhere/' };
      if (u.includes('/forbidden')) return { url: u, status: 403 };
      if (u.includes('/err')) return { url: u, status: 500 };
      if (u.includes('/dead')) return { url: u, status: 0, error: 'timeout' };
      if (u.includes('xn--')) return { url: u, status: 0, error: 'Host not allowed' };
      return { url: u, status: 200 };
    });
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results, ms: 12 }) });
  });
  return calls;
}
const okFetch = (body, extra = {}) => ({ requested_url: 'https://example.com/', final_url: 'https://example.com/', status: 200, redirects: [], headers: { 'content-type': 'text/html; charset=UTF-8' }, body, binary: false, truncated: false, ...extra });

(async () => {
  const browser = await chromium.launch();
  async function fresh(cfg, vp = { width: 1280, height: 900 }) {
    const ctx = await browser.newContext({ viewport: vp, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', m => { if (m.type() === 'error' && !/font|net::|Failed to load/i.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', e => errs.push('pageerror ' + e.message));
    const calls = makeRoutes(page, cfg);
    await page.goto(URL_);
    return { ctx, page, errs, calls };
  }
  const $ = (page, id) => page.locator('#blc-' + id);
  const cardVal = async (page, label) => { const c = page.locator('.blc-sc', { hasText: label }).first(); return parseInt(await c.locator('b').textContent(), 10); };
  const urlsInTable = async page => page.locator('#blc-tbody tr td:nth-child(2) a').allTextContents();

  // 1. initial state
  {
    const { ctx, page, errs, calls } = await fresh({ fetch: okFetch(fixture50()) });
    await page.waitForTimeout(300);
    ok(calls.fetch === 0 && calls.status === 0, 'no auto run on load');
    ok(await $(page, 'url').inputValue() === 'https://wordpress.org/', 'sample URL preloaded');
    ok(await page.locator('input[name=blc-scope]:checked').getAttribute('value') === 'all', 'All links preselected');
    ok(await $(page, 'img').isChecked() === false && await $(page, 'skip').isChecked() === true, 'toggle defaults');
    ok(await $(page, 'empty').isVisible() && !(await $(page, 'res').isVisible()), 'empty state shown, results hidden');
    ok(/sent to QualiPulse/.test(await $(page, 'priv').textContent()), 'honest privacy note');
    // keyboard focus
    let seen = 0, total = 0;
    await page.keyboard.press('Tab');
    for (let i = 0; i < 12; i++) {
      const f = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); const lab = e.closest('label.x, .blc-seg label'); const lcs = lab ? getComputedStyle(lab) : null; return (cs.outlineStyle === 'solid' && parseFloat(cs.outlineWidth) >= 2) || (lcs && lcs.outlineStyle === 'solid' && parseFloat(lcs.outlineWidth) >= 2) || e.matches('input[type=checkbox]') ; });
      total++; if (f) seen++;
      await page.keyboard.press('Tab');
    }
    ok(seen === total, 'every tab stop shows a focus ring: ' + seen + '/' + total);
    await page.focus('#blc-go');
    const o = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth);
    ok(/solid 2px/.test(o), 'focus outline on button: ' + o);
    await page.screenshot({ path: path.join(__dirname, 'shots/1280-empty.png'), fullPage: true });
    ok(errs.length === 0, 'no console errors on load ' + errs.join('|'));
    await ctx.close();
  }

  // 2. the 50 link fixture, full run
  {
    const cfg = { fetch: okFetch(fixture50()), statusDelay: 60 };
    const { ctx, page, errs, calls } = await fresh(cfg);
    await $(page, 'url').fill('example.com');
    await $(page, 'go').click();
    await page.waitForSelector('#blc-tbody tr');
    // observe progress
    await page.waitForFunction(() => document.querySelector('#blc-go').disabled === false, null, { timeout: 15000 });
    ok(calls.fetch === 1 && calls.lastFetch.max_kb === 1024, 'one fetch with max_kb 1024');
    ok(calls.lastFetch.url === 'https://example.com/', 'schemeless URL gets https: ' + calls.lastFetch.url);
    // expected unique web links: 20 internal + 12 ext + gone1 gone2 gone3 moved1 moved2 forbidden err dead = 8, proto=1, spaces=1, www=1, subdomain=1, unicode=1 => 20+12+8+5 = 45 (page-1 dup merged)
    ok(calls.status === 3 || calls.status === 3, 'status calls: ' + calls.status);
    const checkedUrls = calls.urls;
    ok(checkedUrls.length === 45, 'checked 45 unique links: ' + checkedUrls.length);
    ok(new Set(checkedUrls).size === 45, 'no duplicates sent');
    ok(checkedUrls.includes('https://cdn.example.org/proto'), 'protocol relative resolved with https');
    ok(checkedUrls.includes('https://example.com/with%20space/'), 'space encoded: ' + checkedUrls.find(u => u.includes('space')));
    ok(checkedUrls.some(u => u.includes('xn--')), 'unicode host punycoded');
    ok(!checkedUrls.some(u => u.includes('#') || u.startsWith('mailto')), 'no fragments or mailto sent');
    ok(!checkedUrls.some(u => u.includes('a.png')), 'images not checked by default');
    ok(await cardVal(page, 'Links found') === 48, 'found 48 (45 + 3 skipped): ' + await cardVal(page, 'Links found'));
    ok(await cardVal(page, 'Checked') === 45, 'checked card 45');
    ok(await cardVal(page, 'OK (2xx)') === 36, 'ok 36: ' + await cardVal(page, 'OK (2xx)'));
    ok(await cardVal(page, 'Redirects') === 2, 'redirects 2');
    ok(await cardVal(page, 'Broken') === 5, 'broken 5: ' + await cardVal(page, 'Broken'));
    ok(await cardVal(page, 'Could not connect') === 2, 'could not connect 2 (dead + unicode refused)');
    // sorting: broken first
    const badges = await page.locator('#blc-tbody tr td:first-child .blc-badge').allTextContents();
    ok(/^[×]?\s*404|×404/.test(badges[0].replace(/\s/g, '')) || badges[0].includes('404'), 'first row is broken: ' + badges[0]);
    const firstOkIdx = badges.findIndex(b => b.includes('200'));
    const lastBroken = Math.max(...badges.map((b, i) => (/404|403|500|Could not/.test(b) ? i : -1)));
    ok(lastBroken < firstOkIdx, 'broken rows come before OK rows');
    ok(badges.every(b => b.trim().length > 3), 'every badge has text');
    // redirect target
    const redirRow = page.locator('#blc-tbody tr', { hasText: '/moved-1/' });
    ok((await redirRow.textContent()).includes('https://example.com/new-pricing/'), 'redirect target shown');
    ok((await redirRow.textContent()).includes('straight to the new address'), '301 advice');
    const forb = page.locator('#blc-tbody tr', { hasText: '/forbidden' });
    ok((await forb.textContent()).includes('block automated checks'), '403 advice');
    const dead = page.locator('#blc-tbody tr', { hasText: '/dead' });
    ok((await dead.textContent()).includes('Retry once'), 'timeout advice mentions retry');
    // WordPress note
    ok(await $(page, 'wp').isVisible() && (await $(page, 'wp').textContent()).includes('This looks like a WordPress site'), 'WordPress detected');
    // base internal/external
    const typeCol = await page.locator('#blc-tbody tr', { hasText: 'www.example.com/www' }).locator('td:nth-child(5)').textContent();
    ok(typeCol.includes('Internal'), 'www counts as same site: ' + typeCol);
    const subCol = await page.locator('#blc-tbody tr', { hasText: 'blog.example.com/sub' }).locator('td:nth-child(5)').textContent();
    ok(subCol.includes('Internal'), 'subdomain same registrable domain internal');
    const extCol = await page.locator('#blc-tbody tr', { hasText: 'ext1.example.net' }).locator('td:nth-child(5)').textContent();
    ok(extCol.includes('External'), 'external tag');
    const dupTag = await page.locator('#blc-tbody tr', { hasText: '/page-1/' }).locator('td:nth-child(5)').textContent();
    ok(dupTag.includes('Used 2 times'), 'duplicate merged with count');
    // anchor truncation
    // filters
    await page.locator('#blc-filter label', { hasText: /^Broken/ }).click();
    ok(await page.locator('#blc-tbody tr').count() === 7, 'broken filter rows (5 broken + 2 unreachable): ' + await page.locator('#blc-tbody tr').count());
    await page.locator('#blc-filter label', { hasText: /^Redirects/ }).click();
    ok(await page.locator('#blc-tbody tr').count() === 2, 'redirect filter 2');
    await page.locator('#blc-filter label', { hasText: /^OK/ }).click();
    ok(await page.locator('#blc-tbody tr').count() === 36, 'ok filter 36');
    await page.locator('#blc-filter label', { hasText: /^Skipped/ }).click();
    ok(await page.locator('#blc-tbody tr').count() === 3, 'skipped filter 3');
    ok((await page.locator('#blc-tbody').textContent()).includes('mailto'), 'mailto listed as skipped');
    await page.locator('#blc-filter label', { hasText: /^All/ }).first().click();
    // copy broken
    await $(page, 'copy-broken').click();
    await page.waitForFunction(() => document.querySelector('#blc-copy-broken').textContent === 'Copied'); ok(true, 'copy shows Copied');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    ok(clip.split('\n').length === 7 && clip.includes('https://example.com/gone-1/ (404 Not found)'), 'clipboard has 7 broken lines: ' + clip.split('\n').length);
    // per row copy
    await page.locator('#blc-tbody tr').first().locator('button').click();
    const clip2 = await page.evaluate(() => navigator.clipboard.readText());
    ok(/^https?:\/\//.test(clip2) && !clip2.includes(' '), 'row copy copies URL: ' + clip2);
    // CSV
    const [dl] = await Promise.all([page.waitForEvent('download'), $(page, 'csv').click()]);
    ok(dl.suggestedFilename() === 'broken-links.csv', 'csv filename ' + dl.suggestedFilename());
    const csv = fs.readFileSync(await dl.path(), 'utf8');
    ok(csv.includes('"Status code","Status","Link URL"'), 'csv header');
    ok(csv.includes('"\'=HYPERLINK(""http://evil"",""click"")"'), 'formula = neutralised');
    ok(csv.includes('"\'+cmd|x"'), 'formula + neutralised');
    ok(csv.includes('"\'@SUM(1)"'), 'formula @ neutralised');
    ok(!/(^|,)"[=+@]/m.test(csv.replace(/^﻿/, '')), 'no cell starts with = + @');
    ok(csv.split('\r\n').length === 49, 'csv rows = header + 48: ' + csv.split('\r\n').length);
    await page.screenshot({ path: path.join(__dirname, 'shots/1280.png'), fullPage: true });
    ok(errs.length === 0, 'no console errors in full run ' + errs.join('|'));
    await ctx.close();
  }

  // 3. non-WP, base href, images toggle, internal only, skip toggle off
  {
    const cfg = { fetch: okFetch(fixture50({ wp: false, base: 'https://other.example.org/docs/' }), { final_url: 'https://example.com/start' }) };
    const { ctx, page, calls } = await fresh(cfg);
    await $(page, 'url').fill('https://example.com/start');
    await page.locator('input[name=blc-scope][value=internal]').check({ force: true });
    await $(page, 'img').check();
    await $(page, 'skip').uncheck();
    await $(page, 'go').click();
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    ok(!(await $(page, 'wp').isVisible()), 'no WordPress note on non WP page');
    // base href other.example.org => all the "internal" relative links resolve to other.example.org which is NOT the page host => external. so internal only should be only www.example.com + blog.example.com + absolute ones
    const urls = calls.urls;
    ok(urls.every(u => /example\.com/.test(u)), 'internal only sends only example.com links: ' + urls.length + ' ' + urls.slice(0, 3));
    ok(!(await $(page, 'tbody').textContent()).includes('mailto'), 'skip toggle off hides mailto rows');
    await ctx.close();
    const c2 = await fresh({ fetch: okFetch(fixture50({ wp: false, base: 'https://other.example.org/docs/' }), { final_url: 'https://example.com/start' }) });
    await c2.page.locator('#blc-url').fill('https://example.com/start');
    await c2.page.locator('#blc-img').check();
    await c2.page.locator('#blc-go').click();
    await c2.page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    ok(c2.calls.urls.includes('https://other.example.org/page-1/'), 'base href honoured');
    ok(c2.calls.urls.includes('https://other.example.org/img/a.png'), 'image links checked when toggled');
    ok(!c2.calls.urls.some(u => u.startsWith('data:')), 'data URI image not sent');
    ok((await c2.page.locator('#blc-tbody tr', { hasText: 'a.png' }).textContent()).includes('Image'), 'image tag');
    await c2.ctx.close();
    const c3 = await fresh({ fetch: okFetch(fixture50({ wp: false }), { final_url: 'https://example.com/start' }) });
    await c3.page.locator('input[name=blc-scope][value=external]').check({ force: true });
    await c3.page.locator('#blc-go').click();
    await c3.page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    ok(c3.calls.urls.every(u => !/^https:\/\/(www\.|blog\.)?example\.com/.test(u)), 'external only excludes example.com');
    ok((await c3.page.locator('#blc-info').textContent()).includes('outside your'), 'info mentions links left out');
    await c3.ctx.close();
  }

  // 4. page-level problems
  const problems = [
    ['page 404', { fetch: okFetch('<a href="/x">x</a>', { status: 404 }) }, /itself failed: it returned 404/],
    ['page 403', { fetch: okFetch('<a href="/x">x</a>', { status: 403 }) }, /refuse automated requests/],
    ['binary', { fetch: okFetch('', { binary: true, headers: { 'content-type': 'application/pdf' } }) }, /not a web page/],
    ['json content type', { fetch: okFetch('{"a":1}', { headers: { 'content-type': 'application/json' } }) }, /not a web page \(content type application\/json\)/],
    ['fetch error', { fetch: { error: 'Host could not be resolved', status: 0 } }, /could not be fetched: Host could not be resolved/],
    ['network fail', { fetch: {}, fetchAbort: true }, /Could not reach the QualiPulse server/],
    ['non json reply', { fetchRaw: '<html>Bad gateway</html>', fetch: {} }, /could not read/],
    ['429 on fetch', { fetch: {}, fetchRaw: undefined }, null],
  ];
  for (const [name, cfg, re] of problems) {
    if (!re) continue;
    const { ctx, page, errs } = await fresh(cfg);
    await $(page, 'go').click();
    await page.waitForSelector('#blc-msg:not([hidden])');
    const t = await $(page, 'msg').textContent();
    ok(re.test(t), name + ': ' + t.slice(0, 110));
    ok(await $(page, 'go').isEnabled() && await $(page, 'url').isEnabled(), name + ': controls re-enabled');
    ok(errs.length === 0, name + ': no console errors');
    await ctx.close();
  }
  {
    const { ctx, page } = await fresh({ fetch: okFetch('<html><body><p>No links here</p></body></html>') });
    await $(page, 'go').click();
    await page.waitForSelector('#blc-msg:not([hidden])');
    ok(/No links were found/.test(await $(page, 'msg').textContent()), 'zero links message');
    await ctx.close();
  }
  {
    const cfg = { fetch: okFetch('<a href="/a">A</a><a href="/b">B</a>', { truncated: true }) };
    const { ctx, page } = await fresh(cfg);
    await $(page, 'go').click();
    await page.waitForFunction(() => document.querySelectorAll('#blc-tbody tr').length === 2);
    ok(/cut at 1 MB/.test(await $(page, 'info').textContent()), 'truncated note shown');
    await ctx.close();
  }
  {
    const { ctx, page } = await fresh({ fetch: {}, fetchRaw: JSON.stringify({ message: 'You have made too many requests. Please wait a while.', code: 'rl', data: { status: 429 } }), fetchStatusHttp: 429 });
    await $(page, 'go').click();
    await page.waitForSelector('#blc-msg:not([hidden])');
    const t = await $(page, 'msg').textContent();
    ok(/too many requests/.test(t) && /Try again later/.test(t), '429 on fetch shows message and calm explanation');
    await ctx.close();
  }

  // 5. input validation
  {
    const { ctx, page, calls } = await fresh({ fetch: okFetch(fixture50()) });
    for (const [v, re] of [['', /Enter the address/], ['https://exa mple.com', /spaces/], ['ftp://example.com/', /http and https/], ['https://example.com:8080/', /ports 80 and 443/], ['localhost', /full domain/], ['mailto:a@b.c', /http and https/]]) {
      await $(page, 'url').fill(v);
      await $(page, 'go').click();
      const t = await $(page, 'url-e').textContent();
      ok(re.test(t) && (await $(page, 'url').getAttribute('aria-invalid')) === 'true', 'validation "' + v + '": ' + t);
    }
    ok(calls.fetch === 0, 'no server calls for invalid input');
    await ctx.close();
  }

  // 6. cap: 80 links, 60 checked, 3 status calls
  {
    const { ctx, page, calls } = await fresh({ fetch: okFetch(manyLinks(80), { final_url: 'https://example.com/' }) });
    await $(page, 'go').click();
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    ok(calls.urls.length === 60 && calls.status === 3, 'capped at 60 in 3 calls: ' + calls.urls.length + '/' + calls.status);
    ok(/20 links were not checked/.test(await $(page, 'info').textContent()), 'cap note');
    ok(await cardVal(page, 'Links found') === 80, '80 found');
    await page.locator('#blc-filter label', { hasText: /^Skipped/ }).click();
    ok(await page.locator('#blc-tbody tr').count() === 20, '20 not checked rows');
    ok((await page.locator('#blc-tbody tr').first().textContent()).includes('Not checked'), 'not checked badge text');
    await ctx.close();
    const c2 = await fresh({ fetch: okFetch(manyLinks(80), { final_url: 'https://example.com/' }) });
    await c2.page.locator('input[name=blc-cap][value=internal]').check({ force: true });
    await c2.page.locator('#blc-go').click();
    await c2.page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    const internalSent = c2.calls.urls.filter(u => u.startsWith('https://example.com/')).length;
    ok(internalSent === 40, 'internal first: all 40 internal checked: ' + internalSent);
    await c2.ctx.close();
  }

  // 7. partial failure (second batch non json 502) then retry
  {
    const cfg = { fetch: okFetch(manyLinks(50), { final_url: 'https://example.com/' }), statusFail: { 2: { http: 502, json: false } } };
    const { ctx, page, calls } = await fresh(cfg);
    await $(page, 'go').click();
    await page.waitForSelector('#blc-msg:not([hidden])');
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled);
    ok(/server returned an error \(502\)/.test(await $(page, 'msg').textContent()), 'non JSON mid run message');
    ok(await cardVal(page, 'Checked') === 20, 'partial results kept: 20 checked');
    ok(await $(page, 'retry').isVisible(), 'retry visible');
    ok(/Retry 30 links/.test(await $(page, 'retry').textContent()), 'retry label: ' + await $(page, 'retry').textContent());
    ok(await $(page, 'go').isEnabled(), 'controls enabled after failure');
    await $(page, 'retry').click();
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelector('#blc-retry').hidden);
    ok(await cardVal(page, 'Checked') === 50, 'retry completes all 50');
    ok(!(await $(page, 'msg').isVisible()), 'message cleared after success');
    await ctx.close();
  }
  // 8. 429 on second batch
  {
    const cfg = { fetch: okFetch(manyLinks(50), { final_url: 'https://example.com/' }), statusFail: { 2: { http: 429, message: 'Too many requests. Please slow down.' } } };
    const { ctx, page } = await fresh(cfg);
    await $(page, 'go').click();
    await page.waitForSelector('#blc-msg:not([hidden])');
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled);
    const t = await $(page, 'msg').textContent();
    ok(t.includes('Too many requests. Please slow down.') && /Try again later/.test(t) && /20 links were checked/.test(t), '429 message: ' + t);
    ok(await cardVal(page, 'Checked') === 20, '429 keeps partial results');
    await ctx.close();
  }
  // 9. cancel mid run
  {
    const cfg = { fetch: okFetch(manyLinks(50), { final_url: 'https://example.com/' }), statusDelay: 1500 };
    const { ctx, page, errs } = await fresh(cfg);
    await $(page, 'go').click();
    await page.waitForSelector('#blc-prog:not([hidden])');
    ok(await $(page, 'cancel').isVisible(), 'cancel visible while running');
    ok(await $(page, 'go').isDisabled(), 'go disabled while running');
    await page.waitForFunction(() => /Checking links: 0 of 50/.test(document.querySelector('#blc-prog-label').textContent));
    await page.screenshot({ path: path.join(__dirname, 'shots/1280-progress.png') });
    await page.waitForFunction(() => /Checking links: 20 of 50/.test(document.querySelector('#blc-prog-label').textContent), null, { timeout: 8000 });
    ok((await $(page, 'bar').getAttribute('aria-valuenow')) === '40', 'progress bar aria-valuenow 40');
    ok(/OK 20/.test(await $(page, 'prog-counts').textContent()), 'live counts: ' + await $(page, 'prog-counts').textContent());
    await $(page, 'cancel').click();
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled);
    ok(/Cancelled\. 20 links/.test(await $(page, 'msg').textContent()), 'cancel message: ' + await $(page, 'msg').textContent());
    ok(await cardVal(page, 'Checked') === 20, 'partial 20 after cancel');
    ok(await $(page, 'retry').isVisible(), 'retry offered after cancel');
    ok(!(await $(page, 'prog').isVisible()), 'progress hidden after cancel');
    await page.waitForTimeout(1800);
    ok(await cardVal(page, 'Checked') === 20, 'no late results after cancel');
    ok(errs.length === 0, 'no console errors on cancel ' + errs.join('|'));
    await ctx.close();
  }
  // 10. reset
  {
    const { ctx, page } = await fresh({ fetch: okFetch(fixture50()) });
    await $(page, 'url').fill('https://zzz.test/');
    await page.locator('input[name=blc-scope][value=external]').check({ force: true });
    await $(page, 'img').check();
    await $(page, 'go').click();
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    await $(page, 'reset').click();
    ok(await $(page, 'url').inputValue() === 'https://wordpress.org/' && await $(page, 'img').isChecked() === false && await page.locator('input[name=blc-scope]:checked').getAttribute('value') === 'all' && await $(page, 'empty').isVisible() && !(await $(page, 'res').isVisible()), 'reset restores starting choices');
    // Enter key runs
    const before = 0;
    await $(page, 'url').press('Enter');
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    ok(true, 'Enter in URL box runs the check');
    await ctx.close();
  }
  // 11. screenshots at 360, 390
  for (const w of [360, 390]) {
    const { ctx, page, errs } = await fresh({ fetch: okFetch(fixture50()), statusDelay: 20 }, { width: w, height: 844 });
    await $(page, 'go').click();
    await page.waitForFunction(() => !document.querySelector('#blc-go').disabled && document.querySelectorAll('#blc-tbody tr').length > 0);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= w, w + 'px no horizontal scroll (scrollWidth ' + sw + ')');
    await page.screenshot({ path: path.join(__dirname, `shots/${w}.png`), fullPage: true });
    await ctx.close();
  }
  {
    const { ctx, page } = await fresh({ fetch: okFetch(fixture50()) }, { width: 1280, height: 900 });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= 1280, '1280 no horizontal scroll');
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
