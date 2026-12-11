const { chromium } = require('playwright');
const path = require('path');
const URL_ = 'file://' + path.resolve(__dirname, '../../out/redirect-checker.preview.html');
let fails = 0;
function ok(c, m) { if (!c) { fails++; console.log('FAIL: ' + m); } else console.log('ok: ' + m); }
const H = (url, status, extra) => Object.assign({ url, status, ms: 100, server: 'nginx', content_type: 'text/html' }, extra || {});
const FX = {
  good3: { requested: 'http://wikipedia.org', hops: [H('http://wikipedia.org/', 301, { location: 'https://wikipedia.org/' }), H('https://wikipedia.org/', 301, { location: 'https://www.wikipedia.org/' }), H('https://www.wikipedia.org/', 200)], loop: false, truncated: false, total_ms: 300 },
  one301: { requested: 'http://a.com', hops: [H('http://a.com/', 301, { location: 'https://a.com/' }), H('https://a.com/', 200)], loop: false, truncated: false, total_ms: 200 },
  none: { requested: 'https://a.com', hops: [H('https://a.com/', 200)], loop: false, truncated: false, total_ms: 90 },
  long: { requested: 'http://a.com', hops: [H('http://a.com/', 301, { location: 'https://a.com/' }), H('https://a.com/', 301, { location: 'https://www.a.com/' }), H('https://www.a.com/', 301, { location: 'https://www.a.com/home/' }), H('https://www.a.com/home/', 301, { location: 'https://www.a.com/home' }), H('https://www.a.com/home', 200)], loop: false, truncated: false, total_ms: 500 },
  temp: { requested: 'http://a.com', hops: [H('http://a.com/', 302, { location: 'https://a.com/' }), H('https://a.com/', 200)], loop: false, truncated: false, total_ms: 200 },
  temp2: { requested: 'https://a.com/x', hops: [H('https://a.com/x', 307, { location: 'https://a.com/promo' }), H('https://a.com/promo', 200)], loop: false, truncated: false, total_ms: 200 },
  loop: { requested: 'https://a.com/a', hops: [H('https://a.com/a', 301, { location: 'https://a.com/b' }), H('https://a.com/b', 301, { location: 'https://a.com/a' }), H('https://a.com/a', 301, { location: 'https://a.com/b' })], loop: true, truncated: false, total_ms: 300 },
  err404: { requested: 'https://a.com/old', hops: [H('https://a.com/old', 301, { location: 'https://a.com/new' }), H('https://a.com/new', 404)], loop: false, truncated: false, total_ms: 200 },
  err0: { requested: 'https://nope.invalid', hops: [{ url: 'https://nope.invalid/', status: 0, ms: 20, error: 'Could not resolve host' }], loop: false, truncated: false, total_ms: 20 },
  cross: { requested: 'https://a.com', hops: [H('https://a.com/', 301, { location: 'https://b.org/' }), H('https://b.org/', 200)], loop: false, truncated: false, total_ms: 100 },
  meta: { requested: 'https://a.com', hops: [H('https://a.com/', 200, { meta_refresh: 'https://a.com/new' })], loop: false, truncated: false, total_ms: 100 },
  blocked: { requested: 'https://a.com', hops: [H('https://a.com/', 302, { location: 'http://10.0.0.1/', blocked: true })], loop: false, truncated: false, total_ms: 100 },
  trunc: { requested: 'https://a.com/1', hops: Array.from({ length: 10 }, (_, i) => H('https://a.com/' + (i + 1), 301, { location: 'https://a.com/' + (i + 2) })), loop: false, truncated: true, total_ms: 1000 },
  slash: { requested: 'https://a.com/x', hops: [H('https://a.com/x', 301, { location: 'https://a.com/x/' }), H('https://a.com/x/', 200)], loop: false, truncated: false, total_ms: 100 },
  www: { requested: 'https://a.com/', hops: [H('https://a.com/', 301, { location: 'https://www.a.com/' }), H('https://www.a.com/', 200)], loop: false, truncated: false, total_ms: 100 },
  e500: { requested: 'https://a.com/', hops: [H('https://a.com/', 500)], loop: false, truncated: false, total_ms: 100 },
  holes: { hops: [null, { url: 'https://a.com/', status: 200 }] }
};
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/font|net::|Failed to load/i.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('pageerror ' + e.message));
  let calls = [], mode = { status: 200, body: FX.good3, delay: 0, raw: null };
  await page.route('**/wp-json/qpc/v1/*', async route => {
    const req = route.request();
    calls.push({ url: req.url(), body: JSON.parse(req.postData() || '{}'), method: req.method() });
    if (mode.delay) await new Promise(r => setTimeout(r, mode.delay));
    try { await route.fulfill({ status: mode.status, contentType: mode.raw != null ? 'text/html' : 'application/json', body: mode.raw != null ? mode.raw : JSON.stringify(mode.body) }); } catch (e) {}
  });
  await page.goto(URL_);
  const $ = id => page.locator('#rdc-' + id);
  const run = async (fx, o) => { mode = Object.assign({ status: 200, body: fx, delay: 0, raw: null }, o || {}); await $('go').click(); await page.waitForTimeout(200); };
  const verdict = async () => (await page.locator('.rdc-verdict h3').textContent()).trim();
  const resText = async () => await $('res').innerText();

  ok(calls.length === 0, 'no server call on load');
  ok(await $('url').inputValue() === 'http://wikipedia.org', 'preloaded sample');
  ok((await resText()).includes('Press Check redirects'), 'empty state shown');
  ok(await page.locator('input[name=rdc-ua]:checked').getAttribute('value') === 'default', 'Desktop preloaded');
  ok(await page.locator('input[type=text]:visible').count() === 1, 'only one text box');

  // sample chain via Enter
  mode = { status: 200, body: FX.good3, delay: 0, raw: null };
  await $('url').press('Enter'); await page.waitForTimeout(250);
  ok(calls.length === 1 && calls[0].url.endsWith('/chain') && calls[0].method === 'POST', 'Enter runs a POST to chain');
  ok(calls[0].body.ua === 'default' && calls[0].body.url === 'http://wikipedia.org', 'desktop ua and url sent: ' + JSON.stringify(calls[0].body));
  let t = await resText();
  ok((await verdict()).includes('Okay'), 'two perm hops is Okay: ' + await verdict());
  ok(t.includes('301 Moved Permanently') && t.includes('200 OK') && t.includes('Step 3'), 'timeline labels');
  ok(await page.locator('.rdc-hop').count() === 3, '3 hop items');
  ok(t.includes('Redirects to step 2'), 'arrow text');
  ok(await page.locator('.rdc-stat dd').first().textContent() === '2', 'redirect count 2');
  ok(t.includes('Final URL') && t.includes('https://www.wikipedia.org/'), 'final url');
  ok(t.includes('300 ms'), 'total time');
  ok(t.includes('http to https on the same host'), 'https note');
  await page.screenshot({ path: path.join(__dirname, 'shots/1280.png'), fullPage: true });

  // copy buttons
  await page.locator('.rdc-cp').nth(1).click(); await page.waitForTimeout(100);
  ok((await page.locator('.rdc-cp').nth(1).textContent()) === 'Copied', 'per URL copy confirms');
  ok(await page.evaluate(() => navigator.clipboard.readText()) === 'http://wikipedia.org/', 'clipboard has hop url');
  await $('copy').click(); await page.waitForTimeout(100);
  const rep = await page.evaluate(() => navigator.clipboard.readText());
  ok(rep.includes('Redirect check report') && rep.includes('1. 301 Moved Permanently, 100 ms') && rep.includes('Final status: 200 OK'), 'report text');
  ok(!/[–—]/.test(rep), 'no dashes in report');
  ok((await $('copy').textContent()) === 'Copied', 'copy report confirms');

  // mobile ua
  calls = [];
  await page.locator('input[name=rdc-ua][value=mobile]').check(); await run(FX.one301);
  ok(calls[0].body.ua === 'mobile', 'mobile ua sent');
  ok((await verdict()).includes('Good'), 'one 301 is Good');
  ok((await page.locator('.rdc-stat dd').nth(3).textContent()) === 'Mobile', 'mobile shown');

  // schemeless
  calls = [];
  await $('url').fill('example.com/old page'); await run(FX.none);
  ok(calls.length === 0 && (await $('url-e').textContent()).includes('spaces'), 'space error, no call: ' + await $('url-e').textContent());
  await $('url').fill('example.com/old'); await run(FX.none);
  ok(calls[0].body.url === 'https://example.com/old', 'scheme added: ' + calls[0].body.url);
  ok((await verdict()).includes('Good') && (await resText()).includes('No redirects'), 'zero redirects Good');
  ok((await resText()).includes('https:// was added'), 'scheme note shown');

  for (const [bad, frag] of [['', 'Enter a web address'], ['ftp://x.com/a', 'Only http and https'], ['localhost', 'public domain'], ['https://x.com:8080/a', 'standard ports'], ['mailto:a@b.com', 'Only http and https'], ['http://', 'valid web address']]) {
    calls = []; await $('url').fill(bad); await run(FX.none);
    const e = await $('url-e').textContent();
    ok(calls.length === 0 && e.includes(frag), 'bad input "' + bad + '": ' + e);
  }
  ok(await $('url').getAttribute('aria-invalid') === 'true', 'aria-invalid set');
  await $('url').fill('a.com'); ok((await $('url-e').textContent()) === '', 'error clears on typing');

  const cases = [
    ['long', FX.long, 'Needs work', ['Redirect chain with 4 hops', 'trailing slash only', 'non www to www']],
    ['temp', FX.temp, 'Needs work', ['temporary redirect that looks permanent', 'Check this is intended']],
    ['temp2', FX.temp2, 'Okay', ['307 temporary redirect', 'Check this is intended']],
    ['loop', FX.loop, 'Needs work', ['Redirect loop', 'Not reached']],
    ['err404', FX.err404, 'Needs work', ['Final page returns 404 Not Found']],
    ['err0', FX.err0, 'Needs work', ['No response', 'Could not resolve host']],
    ['cross', FX.cross, 'Good', ['different domain']],
    ['meta', FX.meta, 'Okay', ['meta refresh found']],
    ['blocked', FX.blocked, 'Needs work', ['refused']],
    ['trunc', FX.trunc, 'Needs work', ['Chain cut off']],
    ['slash', FX.slash, 'Good', ['trailing slash only']],
    ['www', FX.www, 'Good', ['non www to www']],
    ['e500', FX.e500, 'Needs work', ['500 Server Error']]
  ];
  for (const [n, fx, v, frags] of cases) {
    await $('url').fill('https://a.com'); await run(fx);
    const vt = await verdict(); const tx = await resText();
    ok(vt.includes(v), n + ' verdict ' + v + ' got ' + vt);
    for (const f of frags) ok(tx.toLowerCase().includes(f.toLowerCase()), n + ' shows "' + f + '"');
  }
  await $('url').fill('https://a.com'); await run(FX.long);
  await page.screenshot({ path: path.join(__dirname, 'shots/1280-long.png'), fullPage: true });
  ok(await $('status').textContent() !== '', 'status line updates');

  // holes
  await run(FX.holes);
  ok((await resText()).includes('200 OK'), 'null hop tolerated');
  await run({}); ok((await $('err').textContent()).includes('no redirect steps'), 'empty object message');
  ok(!(await $('go').isDisabled()), 'go re-enabled');

  // 429
  await run(null, { status: 429, body: { code: 'rate_limited', message: 'Too many requests. Please slow down.', data: { status: 429 } } });
  let et = await $('err').textContent();
  ok(et.includes('Too many requests. Please slow down.') && et.includes('60'), '429 message: ' + et);
  ok(!(await $('go').isDisabled()), 'controls re-enabled after 429');
  // 400
  await run(null, { status: 400, body: { code: 'bad', message: 'That address points to a private network.' } });
  ok((await $('err').textContent()).includes('private network'), '400 message verbatim');
  // non json
  await run(null, { status: 200, raw: '<html>oops</html>' });
  ok((await $('err').textContent()).includes('could not read'), 'non JSON friendly');
  await run(null, { status: 502, raw: '' });
  ok((await $('err').textContent()).includes('could not read'), 'empty reply friendly');
  // network failure
  await page.unroute('**/wp-json/qpc/v1/*');
  await page.route('**/wp-json/qpc/v1/*', r => r.abort('failed'));
  await $('go').click(); await page.waitForTimeout(250);
  ok((await $('err').textContent()).includes('Could not reach'), 'network failure message');
  ok(!(await $('go').isDisabled()), 'controls re-enabled after network failure');
  await page.unroute('**/wp-json/qpc/v1/*');
  await page.route('**/wp-json/qpc/v1/*', async route => {
    calls.push({ body: JSON.parse(route.request().postData() || '{}') });
    if (mode.delay) await new Promise(r => setTimeout(r, mode.delay));
    try { await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mode.body) }); } catch (e) {}
  });

  // slow + cancel
  mode = { body: FX.one301, delay: 1500 }; calls = [];
  await $('go').click(); await page.waitForTimeout(300);
  ok(await $('go').isDisabled() && await $('cancel').isVisible(), 'loading state: disabled and Cancel visible');
  ok((await $('status').textContent()).includes('Checking'), 'loading text');
  await page.screenshot({ path: path.join(__dirname, 'shots/loading.png') });
  await $('cancel').click(); await page.waitForTimeout(200);
  ok((await $('err').textContent()).includes('cancelled'), 'cancel message');
  ok(!(await $('go').isDisabled()) && !(await $('cancel').isVisible()), 'controls back after cancel');
  await page.waitForTimeout(1500);
  ok(!(await resText()).includes('Step 1'), 'cancelled result not shown late');
  // slow completes
  await $('go').click(); await page.waitForTimeout(1900);
  ok((await verdict()).includes('Good'), 'slow reply renders');

  // reset
  await $('url').fill('zzz.com'); await page.locator('input[name=rdc-ua][value=mobile]').check();
  await $('reset').click();
  ok(await $('url').inputValue() === 'http://wikipedia.org' && await page.locator('input[name=rdc-ua]:checked').getAttribute('value') === 'default', 'reset restores');
  ok((await resText()).includes('Press Check redirects') && (await $('err').textContent()) === '', 'reset clears results');

  // keyboard focus
  await page.goto(URL_);
  await page.focus('#rdc-url');
  const seen = [];
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); const lab = e.closest('label'); const so = lab ? getComputedStyle(lab).outlineStyle + getComputedStyle(lab).outlineWidth : ''; return e.id || e.name + ':' + e.value; });
    seen.push(f);
  }
  console.log('tab order', seen.join(' > '));
  await page.focus('#rdc-go');
  ok(await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }), 'button focus ring');
  await page.locator('input[name=rdc-ua][value=default]').focus(); await page.keyboard.press('ArrowRight');
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('input[name=rdc-ua]:checked').closest('label')).outlineStyle !== 'none'), 'radio label focus ring');

  ok(errs.length === 0, 'no console errors ' + errs.join('|'));
  // screenshots at three widths with a result
  await page.unroute('**/wp-json/qpc/v1/*');
  await page.route('**/wp-json/qpc/v1/*', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FX.long) }));
  for (const w of [360, 390]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto(URL_); await page.click('#rdc-go'); await page.waitForTimeout(300);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= w, 'no horizontal scroll at ' + w + ' (scrollWidth ' + sw + ')');
    await page.screenshot({ path: path.join(__dirname, 'shots/' + w + '.png'), fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(URL_); await page.click('#rdc-go'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 1280, 'no horizontal scroll at 1280');
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
