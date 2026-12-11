const { chromium } = require('playwright');
const URL_ = 'file:///home/user/AI-Testing/qualipulse/free-tools/out/robots-txt-tester.preview.html';
let fails = 0, passes = 0;
function ok(c, m) { if (c) passes++; else { fails++; console.log('FAIL:', m); } }
function eq(a, b, m) { ok(JSON.stringify(a) === JSON.stringify(b), m + ' expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); }

const SIMPLE = 'User-agent: *\nDisallow: /private/\nAllow: /private/public/\nCrawl-delay: 10\nFoo: bar\nbadline\n\nUser-agent: Googlebot\nDisallow: /blog/draft\n\nSitemap: https://www.example.com/sitemap_index.xml\n';
const NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
function urlset(entries, ns) { return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="' + (ns === undefined ? NS : ns) + '">' + entries.join('') + '</urlset>'; }
function u(loc, extra) { return '<url><loc>' + loc + '</loc>' + (extra || '') + '</url>'; }

(async () => {
  const b = await chromium.launch();

  // ---------- pure matching table (expected values worked out by hand from Google's spec examples) ----------
  {
    const p = await b.newPage();
    await p.goto(URL_);
    const T = (txt, agent, url) => p.evaluate(([t, a, x]) => window.rttApi.test(t, a, x), [txt, agent, url]);
    const E = 'https://example.com';
    const cases = [
      // [robots, agent, path, allowed, winning line (0 = none)]
      ['User-agent: *\nAllow: /p\nDisallow: /', 'googlebot', '/page', true, 2],
      ['User-agent: *\nAllow: /folder\nDisallow: /folder', 'googlebot', '/folder/page', true, 2],
      ['User-agent: *\nAllow: /page\nDisallow: /*.htm', 'googlebot', '/page.htm', false, 3],
      ['User-agent: *\nAllow: /page\nDisallow: /*.ph', 'googlebot', '/page.php5', true, 2],
      ['User-agent: *\nAllow: /$\nDisallow: /', 'googlebot', '/', true, 2],
      ['User-agent: *\nAllow: /$\nDisallow: /', 'googlebot', '/page.htm', false, 3],
      ['User-agent: *\nDisallow: /fish', 'googlebot', '/fish.html', false, 2],
      ['User-agent: *\nDisallow: /fish', 'googlebot', '/Fish.asp', true, 0],
      ['User-agent: *\nDisallow: /fish', 'googlebot', '/catfish', true, 0],
      ['User-agent: *\nDisallow: /fish', 'googlebot', '/?id=fish', true, 0],
      ['User-agent: *\nDisallow: /fish/', 'googlebot', '/fish/?id=anything', false, 2],
      ['User-agent: *\nDisallow: /fish/', 'googlebot', '/fish', true, 0],
      ['User-agent: *\nDisallow: /*.php', 'googlebot', '/folder/filename.php?parameters', false, 2],
      ['User-agent: *\nDisallow: /*.php', 'googlebot', '/', true, 0],
      ['User-agent: *\nDisallow: /*.php', 'googlebot', '/windows.PHP', true, 0],
      ['User-agent: *\nDisallow: /*.php', 'googlebot', '/filename.php/', false, 2],
      ['User-agent: *\nDisallow: /*.php$', 'googlebot', '/filename.php', false, 2],
      ['User-agent: *\nDisallow: /*.php$', 'googlebot', '/filename.php?parameters', true, 0],
      ['User-agent: *\nDisallow: /*.php$', 'googlebot', '/filename.php5', true, 0],
      ['User-agent: *\nDisallow: /fish*.php', 'googlebot', '/fishheads/catfish.php?parameters', false, 2],
      ['User-agent: *\nDisallow: /fish*.php', 'googlebot', '/Fish.PHP', true, 0],
      ['User-agent: *\nDisallow: /fish*', 'googlebot', '/fish', false, 2],
      ['User-agent: *\nDisallow: /$', 'googlebot', '/', false, 2],
      ['User-agent: *\nDisallow: /$', 'googlebot', '/anything', true, 0],
      // agent selection
      ['User-agent: googlebot-news\nDisallow: /a\nUser-agent: *\nDisallow: /b\nUser-agent: googlebot\nDisallow: /c', 'googlebot', '/c', false, 6],
      ['User-agent: googlebot-news\nDisallow: /a\nUser-agent: *\nDisallow: /b\nUser-agent: googlebot\nDisallow: /c', 'googlebot', '/b', true, 0],
      ['User-agent: googlebot-news\nDisallow: /a\nUser-agent: *\nDisallow: /b\nUser-agent: googlebot\nDisallow: /c', 'googlebot-news', '/a', false, 2],
      ['User-agent: googlebot-news\nDisallow: /a\nUser-agent: *\nDisallow: /b\nUser-agent: googlebot\nDisallow: /c', 'GPTBot', '/b', false, 4],
      ['User-agent: GOOGLEBOT\nDisallow: /x', 'googlebot', '/x', false, 2],
      ['User-agent: googlebot\nDisallow: /a\n\nUser-agent: Googlebot\nDisallow: /b', 'googlebot', '/b', false, 5],
      ['User-agent: googlebot\nDisallow: /a\n\nUser-agent: Googlebot\nDisallow: /b', 'googlebot', '/a', false, 2],
      ['User-agent: bingbot\nUser-agent: googlebot\nDisallow: /x', 'googlebot', '/x', false, 3],
      ['User-agent: bingbot\nDisallow: /', 'googlebot', '/anything', true, 0],
      ['User-agent: googlebot/1.2\nDisallow: /v', 'googlebot', '/v', false, 2],
      // empty rules and ignored lines
      ['User-agent: *\nDisallow:', 'googlebot', '/anything', true, 0],
      ['Disallow: /x\nUser-agent: *\nDisallow: /y', 'googlebot', '/x', true, 0],
      ['User-agent: *\nDisallow: /x # comment', 'googlebot', '/x', false, 2],
      // precedence
      ['User-agent: *\nDisallow: /private/\nAllow: /private/public/', 'googlebot', '/private/public/a.html', true, 3],
      ['User-agent: *\nDisallow: /private/\nAllow: /private/public/', 'googlebot', '/private/x', false, 2],
      // percent encoding and query
      ['User-agent: *\nDisallow: /foo/bar/ツ', 'googlebot', '/foo/bar/%E3%83%84', false, 2],
      ['User-agent: *\nDisallow: /foo/%e3%83%84', 'googlebot', '/foo/%E3%83%84', false, 2],
      ['User-agent: *\nDisallow: /*?sessionid=', 'googlebot', '/page?sessionid=1', false, 2],
      ['User-agent: *\nDisallow: /*?sessionid=', 'googlebot', '/page', true, 0],
    ];
    for (const [t, a, path, al, ln] of cases) {
      const r = await T(t, a, E + path);
      ok(r.allowed === al && r.line === ln, 'match ' + JSON.stringify([t, a, path]) + ' want ' + al + '/' + ln + ' got ' + r.allowed + '/' + r.line);
    }
    console.log('matching table cases:', cases.length);
    // parse details
    const warn = await p.evaluate(() => window.rttApi.parseRobots('Foo: x\nnocolon\nDisallow: /a\nUser-agent: *\nCrawl-delay: 5\nDisallow: x\nSitemap: /rel.xml').warnings.map(w => w.line));
    eq(warn, [1, 2, 3, 5, 6, 7], 'warning lines');
    // lastmod
    const lm = await p.evaluate(() => ['2024-01-31', '2024-02-30', '2024-01-01T10:00:00+00:00', '2024-01-01T10:00:00', '01/02/2024', '2024', 'tomorrow'].map(v => window.rttApi.checkLastmod(v).ok));
    eq(lm, [true, false, true, false, false, true, false], 'lastmod checks');
    await p.close();
  }

  // ---------- UI scenarios with mocked API ----------
  let mock = () => ({ status: 200, body: {} });
  let delay = 0, calls = [];
  async function open(w, h) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|font|file:/i.test(m.text())) errs.push(m.text()); });
    await p.route('**/wp-json/qpc/v1/*', async route => {
      const ep = route.request().url().split('/').pop();
      const body = JSON.parse(route.request().postData() || '{}');
      calls.push({ ep, body });
      const r = mock(ep, body);
      if (delay) await new Promise(r2 => setTimeout(r2, delay));
      if (r.abort) return route.abort();
      await route.fulfill({ status: r.status, contentType: r.raw ? 'text/html' : 'application/json', body: r.raw || JSON.stringify(r.body) });
    });
    await p.goto(URL_);
    await p.waitForTimeout(200);
    return { p, errs };
  }
  const fx = (o) => ({ status: 200, body: Object.assign({ requested_url: '', final_url: '', status: 200, redirects: [], headers: { 'content-type': 'text/plain' }, body: '', binary: false, truncated: false }, o) });
  const res1 = p => p.$eval('#rtt-r1', e => e.innerText);
  const verdict = p => p.$eval('#rtt-top .rtt-verdict strong', e => e.innerText).catch(() => '(none)');

  // A. layout checks
  for (const [w, h] of [[360, 800], [390, 844], [1280, 900]]) {
    const { p, errs } = await open(w, h);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= w, 'no horizontal scroll at ' + w + ' got ' + sw);
    const vis = await p.$$eval('#rtt-root input[type=text],#rtt-root textarea', els => els.filter(e => e.offsetParent).length);
    ok(vis <= 2, 'at most 2 text inputs at load, got ' + vis);
    const v = await p.$eval('#rtt-url', e => e.value);
    eq(v, 'https://www.example.com/blog/post', 'preloaded url');
    eq(await p.$eval('input[name="rtt-ua"]:checked', e => e.value), 'googlebot', 'preloaded agent');
    eq(await p.$eval('#rtt-sm', e => e.value), 'https://www.example.com/sitemap.xml', 'sitemap default from origin');
    ok(errs.length === 0, 'no console errors at load ' + errs.join('|'));
    await p.close();
  }

  // B. main flow
  {
    mock = (ep, body) => ep === 'fetch' ? fx({ requested_url: body.url, final_url: body.url, body: SIMPLE, headers: { 'content-type': 'text/plain; charset=utf-8' } }) : { status: 200, body: {} };
    const { p, errs } = await open(1280, 900);
    await p.click('#rtt-go1'); await p.waitForSelector('#rtt-top .rtt-verdict');
    eq(calls[calls.length - 1], { ep: 'fetch', body: { url: 'https://www.example.com/robots.txt', max_kb: 1024 } }, 'fetch call payload');
    eq(await verdict(p), 'Allowed for Googlebot', 'googlebot /blog/post allowed');
    let t = await res1(p);
    ok(/No rule in it matches/.test(t), 'reason for no rule match');
    ok(/Used for this crawler/.test(t), 'group marked used');
    ok(/Crawl-delay|Crawl-delay/.test(t) && /Google does not support Crawl-delay/.test(t), 'crawl delay warning');
    ok(/Unknown directive "foo"/.test(t), 'unknown directive warning');
    ok(/No colon found/.test(t), 'no colon warning');
    ok(/sitemap_index\.xml/.test(t), 'sitemap line listed');
    eq(await p.$eval('#rtt-sm', e => e.value), 'https://www.example.com/sitemap_index.xml', 'sitemap input from robots');
    // change URL live
    await p.fill('#rtt-url', 'https://www.example.com/blog/draft-1');
    eq(await verdict(p), 'Blocked for Googlebot', 'draft blocked live');
    ok(/Disallow: \/blog\/draft/.test(await res1(p)) && /line 9/.test(await res1(p)), 'winning rule shown with line 9');
    ok(await p.$('#rtt-top .rtt-verdict .rtt-ic') !== null && /Blocked/.test(await verdict(p)), 'status has text not only colour');
    ok((await p.$$('.rtt-rules li.rtt-win')).length === 1, 'one highlighted winner');
    // agent switch
    await p.click('label:has(input[name="rtt-ua"][value="*"])');
    eq(await verdict(p), 'Allowed for any crawler (*)', 'any crawler draft allowed');
    await p.fill('#rtt-url', 'https://www.example.com/private/a');
    eq(await verdict(p), 'Blocked for any crawler (*)', 'any crawler private blocked');
    await p.fill('#rtt-url', 'https://www.example.com/private/public/a');
    eq(await verdict(p), 'Allowed for any crawler (*)', 'allow beats shorter disallow');
    ok(/longest matching path wins/i.test(await res1(p)), 'reason says longest');
    // other agent
    await p.click('label:has(input[name="rtt-ua"][value="other"])');
    ok(await p.isVisible('#rtt-ua-n'), 'other reveals box');
    ok(/Type a crawler name/.test(await p.textContent('#rtt-ua-e')), 'other empty error');
    await p.fill('#rtt-ua-n', 'GPTBot');
    await p.fill('#rtt-url', 'https://www.example.com/private/x');
    eq(await verdict(p), 'Blocked for gptbot', 'other agent falls to *');
    // edits
    await p.click('label:has(input[name="rtt-ua"][value="googlebot"])');
    await p.fill('#rtt-url', 'https://www.example.com/blog/post');
    eq(await verdict(p), 'Allowed for Googlebot', 'back to allowed');
    await p.fill('#rtt-edit', SIMPLE.replace('Disallow: /blog/draft', 'Disallow: /blog/'));
    eq(await verdict(p), 'Blocked for Googlebot', 'edited rules block /blog/post');
    ok(/Your edited text/.test(await res1(p)), 'edited source noted');
    const callsBefore = calls.length;
    await p.click('#rtt-retest');
    eq(calls.length, callsBefore, 'retest does not call server');
    await p.click('#rtt-restore');
    eq(await verdict(p), 'Allowed for Googlebot', 'restored');
    // copy
    await p.click('#rtt-copy1'); await p.waitForTimeout(200);
    ok(['Copied', 'Copy result summary'].includes(await p.textContent('#rtt-copy1')) || await p.isVisible('#rtt-fb'), 'copy gives feedback or fallback');
    // different site => stale prompt
    await p.fill('#rtt-url', 'https://other.example.org/x');
    ok(/different site/.test(await res1(p)), 'stale note for other origin');
    // bad input
    await p.fill('#rtt-url', 'not a url');
    await p.click('#rtt-go1');
    ok(/Use a full public host|does not look like/.test(await p.textContent('#rtt-url-e')), 'bad url error: ' + await p.textContent('#rtt-url-e'));
    await p.fill('#rtt-url', 'https://www.example.com:8080/a'); await p.click('#rtt-go1');
    ok(/ports 80 and 443/.test(await p.textContent('#rtt-url-e')), 'port error');
    await p.fill('#rtt-url', ''); await p.click('#rtt-go1');
    ok(/Enter a website/.test(await p.textContent('#rtt-url-e')), 'empty error');
    // tab 2 default follows and reset
    await p.click('#rtt-reset1');
    eq(await p.$eval('#rtt-url', e => e.value), 'https://www.example.com/blog/post', 'reset url');
    ok(/Press Fetch and test/.test(await res1(p)), 'reset empty state');
    ok(errs.length === 0, 'no console errors in flow ' + errs.join('|'));
    await p.close();
  }

  // C. server outcomes for robots
  const outcomes = [
    ['empty 200', fx({ body: '' }), /Allowed for Googlebot/, /No User-agent groups|nothing restricts/],
    ['404', fx({ status: 404, body: 'Not found' }), /Allowed for Googlebot/, /4xx/],
    ['5xx', fx({ status: 503, body: 'down' }), /Blocked for now/, /12 hours/],
    ['429 in file', fx({ status: 429, body: '' }), /Blocked for now/, /429/],
    ['truncated', fx({ body: 'User-agent: *\nDisallow: /a\n', truncated: true }), /Allowed for Googlebot/, /cut short/],
    ['html body', fx({ body: '<!doctype html><html><body>hi</body></html>' }), /Allowed/, /looks like an HTML page/],
    ['fetch error', fx({ status: 0, error: 'Connection timed out' }), /Could not read robots.txt/, /Connection timed out/],
    ['binary', fx({ binary: true, body: '' }), /Could not read robots.txt/, /binary/],
    ['redirect end', fx({ status: 302, body: '' }), /Allowed/, /five hops/],
    ['huge', fx({ body: 'User-agent: *\nDisallow: /zzz\n' + '# pad\n'.repeat(90000) + 'Disallow: /late\n' }), /Allowed/, /500 KiB/],
    ['429 http', { status: 429, body: { code: 'rate', message: 'Too many requests. Try later.', data: { status: 429 } } }, /Could not fetch robots.txt/, /hourly limit/],
    ['non json', { status: 200, raw: '<html>oops</html>' }, /Could not fetch robots.txt/, /could not read/],
    ['api 400', { status: 400, body: { code: 'bad', message: 'That address is not allowed.', data: { status: 400 } } }, /Could not fetch robots.txt/, /not allowed/],
    ['offline', { abort: true }, /Could not fetch robots.txt/, /Could not reach the QualiPulse server/],
  ];
  for (const [name, r, vre, tre] of outcomes) {
    mock = () => r;
    const { p, errs } = await open(390, 844);
    await p.click('#rtt-go1');
    await p.waitForFunction(() => document.querySelector('#rtt-r1 .rtt-verdict'), null, { timeout: 5000 }).catch(() => {});
    const t = await res1(p);
    ok(vre.test(t) && tre.test(t), 'outcome ' + name + ': ' + t.slice(0, 160).replace(/\n/g, ' '));
    ok(!(await p.$eval('#rtt-go1', e => e.disabled)), 'button re-enabled after ' + name);
    ok(errs.length === 0, 'no console errors ' + name + ' ' + errs.join('|'));
    await p.close();
  }
  // huge: Disallow: /late is beyond 500KiB so ignored
  {
    mock = () => fx({ body: 'User-agent: *\nDisallow: /zzz\n' + '# pad\n'.repeat(90000) + 'Disallow: /late\n' });
    const { p } = await open(1280, 900);
    await p.fill('#rtt-url', 'https://www.example.com/late'); await p.click('#rtt-go1'); await p.waitForSelector('#rtt-top .rtt-verdict');
    eq(await verdict(p), 'Allowed for Googlebot', 'rules past 500 KiB ignored');
    await p.close();
  }

  // D. slow + cancel
  {
    mock = () => fx({ body: SIMPLE }); delay = 1500;
    const { p } = await open(1280, 900);
    await p.click('#rtt-go1');
    ok(await p.$eval('#rtt-go1', e => e.disabled), 'button disabled while loading');
    ok(await p.isVisible('#rtt-cancel1'), 'cancel visible');
    ok(/Fetching robots.txt/.test(await p.textContent('#rtt-st1')), 'loading text');
    await p.click('#rtt-cancel1'); await p.waitForTimeout(300);
    ok(/cancelled/i.test(await res1(p)), 'cancel message');
    ok(!(await p.$eval('#rtt-go1', e => e.disabled)) && !(await p.isVisible('#rtt-cancel1')), 'controls restored after cancel');
    await p.click('#rtt-go1'); await p.waitForSelector('#rtt-top .rtt-verdict', { timeout: 5000 });
    ok(true, 'slow fetch completes');
    delay = 0;
    await p.close();
  }

  // E. keyboard tabs and focus
  {
    mock = () => fx({ body: SIMPLE });
    const { p } = await open(1280, 900);
    await p.focus('#rtt-tab1');
    await p.keyboard.press('ArrowRight');
    eq(await p.getAttribute('#rtt-tab2', 'aria-selected'), 'true', 'arrow right selects tab 2');
    ok(await p.isVisible('#rtt-p2') && !(await p.isVisible('#rtt-p1')), 'panel switched');
    eq(await p.evaluate(() => document.activeElement.id), 'rtt-tab2', 'focus follows');
    await p.keyboard.press('ArrowRight');
    eq(await p.getAttribute('#rtt-tab1', 'aria-selected'), 'true', 'wraps to tab 1');
    await p.keyboard.press('End');
    eq(await p.getAttribute('#rtt-tab2', 'aria-selected'), 'true', 'End');
    await p.keyboard.press('Home');
    eq(await p.getAttribute('#rtt-tab1', 'aria-selected'), 'true', 'Home');
    // tab order focus visibility
    let seen = [];
    for (let i = 0; i < 9; i++) {
      await p.keyboard.press('Tab');
      const o = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); let lab = e.closest('label'); const cs2 = lab ? getComputedStyle(lab) : null; return { id: e.id || e.name || e.tagName, ow: cs.outlineWidth, os: cs.outlineStyle, lo: cs2 ? cs2.outlineWidth + ' ' + cs2.outlineStyle : '' }; });
      seen.push(o);
      ok((o.os === 'solid' && parseFloat(o.ow) >= 2) || /2px solid/.test(o.lo), 'focus visible on ' + JSON.stringify(o));
    }
    // enter submits
    await p.focus('#rtt-url'); await p.keyboard.press('Enter');
    await p.waitForSelector('#rtt-top .rtt-verdict');
    ok(true, 'Enter submits');
    await p.close();
  }

  // F. sitemap validator
  async function runSm(p, body, extra) {
    mock = (ep, bd) => ep === 'fetch' ? fx(Object.assign({ body, requested_url: bd.url, final_url: bd.url, headers: { 'content-type': 'application/xml' } }, extra || {})) : { status: 200, body: {} };
    await p.click('#rtt-tab2');
    await p.fill('#rtt-sm', 'https://www.example.com/sitemap.xml');
    await p.evaluate(() => { document.getElementById('rtt-r2').innerHTML = ''; });
    await p.click('#rtt-go2');
    await p.waitForFunction(() => document.querySelector('#rtt-r2 .rtt-verdict'), null, { timeout: 8000 });
    return p.$eval('#rtt-r2', e => e.innerText);
  }
  {
    const { p, errs } = await open(1280, 900);
    let t = await runSm(p, urlset([u('https://www.example.com/', '<lastmod>2024-01-05</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>'), u('https://www.example.com/a', '<lastmod>2025-03-01T09:30:00+00:00</lastmod>')]));
    ok(/Valid sitemap/.test(t), 'valid sitemap: ' + t.slice(0, 120));
    ok(/2024-01-05 to 2025-03-01/.test(t), 'lastmod range');
    ok(/Check the first 20 URLs/.test(t), 'status button');
    // status check
    mock = (ep, bd) => ep === 'status' ? { status: 200, body: { results: [{ url: 'https://www.example.com/', status: 200 }, { url: 'https://www.example.com/a', status: 301, location: 'https://www.example.com/b' }], ms: 20 } } : { status: 200, body: {} };
    await p.click('#rtt-chk'); await p.waitForSelector('#rtt-chk-out table');
    const st = await p.$eval('#rtt-chk-out', e => e.innerText);
    ok(/1 OK, 1 redirect, 0 error/.test(st) && /Redirect to https:\/\/www.example.com\/b/.test(st), 'status check results ' + st.slice(0, 100));
    const sc = calls.filter(c => c.ep === 'status').pop();
    eq(sc.body.urls.length, 2, 'status urls sent');
    // invalid XML
    t = await runSm(p, '<urlset xmlns="' + NS + '"><url><loc>https://www.example.com/?a=1&b=2</loc></url></urlset>');
    ok(/Problems found/.test(t) && /not well formed XML/.test(t), 'invalid xml');
    t = await runSm(p, '<html><body>hello</body></html>');
    ok(/root element is <html>/.test(t), 'wrong root');
    t = await runSm(p, urlset([u('https://www.example.com/')], 'http://example.com/wrong'));
    ok(/namespace/.test(t) && /Problems found/.test(t), 'wrong namespace');
    t = await runSm(p, urlset([u('/relative'), u('https://www.example.com/dup'), u('https://www.example.com/dup'), u('https://blog.example.com/x'), u('https://www.example.com/lm', '<lastmod>01/02/2024</lastmod><priority>1.5</priority><changefreq>sometimes</changefreq>'), '<url><lastmod>2024-01-01</lastmod></url>', u('https://www.example.com/' + 'a'.repeat(2100))]));
    ok(/not an absolute/.test(t), 'relative url flagged');
    ok(/Duplicate address/.test(t), 'duplicate flagged');
    ok(/different host/.test(t), 'host flagged');
    ok(/not a W3C date/.test(t), 'lastmod flagged');
    ok(/outside 0.0 to 1.0/.test(t), 'priority flagged');
    ok(/changefreq. value is not allowed/.test(t), 'changefreq flagged');
    ok(/no <loc>/.test(t), 'missing loc flagged');
    ok(/2,048 characters or longer/.test(t), 'long url flagged');
    // index
    const idx = '<?xml version="1.0"?><sitemapindex xmlns="' + NS + '">' + ['a', 'b', 'c', 'd'].map(x => '<sitemap><loc>https://www.example.com/sm-' + x + '.xml</loc><lastmod>2025-01-01</lastmod></sitemap>').join('') + '</sitemapindex>';
    t = await runSm(p, idx);
    ok(/sitemap index/.test(t) && /Child sitemaps/.test(t), 'index recognised');
    eq((await p.$$('#rtt-r2 button[data-child]')).length, 3, 'three child buttons');
    ok(/costs one server call/.test(t), 'cost stated');
    mock = (ep, bd) => ep === 'fetch' ? fx({ body: urlset([u('https://www.example.com/c1')]), requested_url: bd.url, final_url: bd.url }) : { status: 200, body: {} };
    await p.click('#rtt-r2 button[data-child="1"]');
    await p.waitForFunction(() => /Valid sitemap/.test(document.querySelector('#rtt-r2').innerText));
    eq(calls.filter(c => c.ep === 'fetch').pop().body.url, 'https://www.example.com/sm-b.xml', 'child fetched');
    // big sitemap 50,001 urls
    const big = urlset(Array.from({ length: 50001 }, (_, i) => u('https://www.example.com/p/' + i)));
    t = await runSm(p, big);
    ok(/50,001 entries/.test(t) && /Problems found/.test(t), 'over 50000 urls flagged: ' + t.slice(0,400).replace(/\n/g,' '));
    // exactly 50,000 fine
    t = await runSm(p, urlset(Array.from({ length: 50000 }, (_, i) => u('https://www.example.com/p/' + i))));
    ok(/Valid sitemap/.test(t), '50000 urls ok');
    const sz = await p.evaluate(() => { const pad = '<!-- ' + 'x'.repeat(52428800) + ' -->'; const r = window.rttApi.validateSitemap('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + pad + '</urlset>', 'https://www.example.com/s.xml'); return Object.values(r.issues).map(i => i.msg).join('|'); });
    ok(/larger than the 50 MB limit/.test(sz), '50 MB limit flagged ' + sz);
    // truncated
    t = await runSm(p, urlset([u('https://www.example.com/a'), u('https://www.example.com/b')]).replace('</urlset>', '<url><loc>https://www.example.com/c'), { truncated: true });
    ok(/too large to read fully/.test(t) && /URL sitemap/.test(t), 'truncated partial: ' + t.slice(0, 200).replace(/\n/g, ' '));
    // 404 and errors
    mock = () => fx({ status: 404, body: 'nope' });
    await p.click('#rtt-go2'); await p.waitForFunction(() => /Sitemap not found/.test(document.querySelector('#rtt-r2').innerText));
    ok(true, 'sitemap 404');
    mock = () => ({ status: 429, body: { code: 'x', message: 'Slow down.', data: { status: 429 } } });
    await p.click('#rtt-go2'); await p.waitForFunction(() => /hourly limit/.test(document.querySelector('#rtt-r2').innerText));
    ok(!(await p.$eval('#rtt-go2', e => e.disabled)), 'sitemap button re-enabled after 429');
    await p.fill('#rtt-sm', 'ftp://x.com/a'); await p.click('#rtt-go2');
    ok(/Only http and https/.test(await p.textContent('#rtt-sm-e')), 'sitemap bad scheme error');
    await p.click('#rtt-reset2');
    eq(await p.$eval('#rtt-sm', e => e.value), 'https://www.example.com/sitemap.xml', 'reset sitemap');
    ok(errs.length === 0, 'no console errors sitemap ' + errs.join('|'));
    await p.close();
  }

  // G. use sitemap line in tab 2
  {
    mock = (ep, bd) => fx({ body: SIMPLE });
    const { p } = await open(1280, 900);
    await p.click('#rtt-go1'); await p.waitForSelector('#rtt-top .rtt-verdict');
    await p.click('#rtt-r1 button[data-sm="0"]');
    ok(await p.isVisible('#rtt-p2'), 'switched to tab 2');
    eq(await p.$eval('#rtt-sm', e => e.value), 'https://www.example.com/sitemap_index.xml', 'sitemap line carried');
    await p.close();
  }

  // H. screenshots
  mock = (ep, bd) => ep === 'fetch' ? fx({ requested_url: bd.url, final_url: bd.url, body: SIMPLE }) : { status: 200, body: {} };
  for (const [w, h] of [[360, 800], [390, 844], [1280, 900]]) {
    mock = (ep, bd) => ep === 'fetch' ? fx({ requested_url: bd.url, final_url: bd.url, body: SIMPLE }) : { status: 200, body: {} };
    const { p } = await open(w, h);
    await p.addStyleTag({ content: 'header,.site-header,[class*=sticky],[class*=header]{position:static!important}' });
    await p.fill('#rtt-url', 'https://www.example.com/blog/draft-1');
    await p.click('#rtt-go1'); await p.waitForSelector('#rtt-top .rtt-verdict');
    await p.locator('#rtt-root').screenshot({ path: 'shots/tab1-' + w + '.png' });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= w, 'no h-scroll after fetch at ' + w + ' got ' + sw);
    await runSm(p, urlset([u('https://www.example.com/', '<lastmod>2024-01-05</lastmod>'), u('/bad'), u('https://www.example.com/x', '<priority>2</priority>')]));
    await p.locator('#rtt-root').screenshot({ path: 'shots/tab2-' + w + '.png' });
    const sw2 = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw2 <= w, 'no h-scroll tab2 at ' + w + ' got ' + sw2);
    await p.close();
  }
  await b.close();
  console.log('passes', passes, 'fails', fails);
  process.exit(fails ? 1 : 0);
})();
