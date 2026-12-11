const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const URL_ = 'file://' + path.resolve(__dirname, '../../out/utm-builder.preview.html');
let fails = 0;
function ok(c, m) { if (!c) { fails++; console.log('FAIL: ' + m); } else console.log('ok: ' + m); }
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/font|net::|Failed to load/i.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('pageerror ' + e.message));
  await page.goto(URL_);
  const $ = id => page.locator('#utb-' + id);
  const set = async (id, v) => { await $(id).fill(v); };
  const settle = () => page.waitForTimeout(250);
  const res = async () => await $('result').inputValue();
  const status = async () => (await $('status').textContent()).trim();
  const warns = async () => (await $('warn').textContent());

  await settle();
  await page.click('#utb-clear'); await page.waitForTimeout(100);
  ok((await status()).startsWith('Still needed: website URL, campaign source'), 'empty state message: ' + await status());

  await $('example').click(); await settle();
  ok(await res() === 'https://example.com/guide?ref=blog&utm_source=linkedin&utm_medium=social&utm_campaign=spring_launch&utm_content=hero_banner#pricing', 'example output: ' + await res());
  ok((await $('n-url').textContent()).includes('https://'), 'scheme note shown');
  ok(await $('tbody').locator('tr').count() === 4, 'param table 4 rows');

  await page.screenshot({ path: path.join(__dirname, 'shots/1280.png'), fullPage: true });

  // replace existing utm
  await set('content',''); await set('url', 'https://example.com/?utm_source=old&x=1&UTM_Medium=z#top'); await set('source','a'); await set('medium','b'); await set('campaign','c'); await settle();
  ok(await res() === 'https://example.com/?x=1&utm_source=a&utm_medium=b&utm_campaign=c#top', 'existing utm replaced, hash last: ' + await res());
  ok((await status()).includes('Replaced 2'), 'replaced note in status: ' + await status());

  // append with & when query exists, no path
  await set('url', 'example.com'); await settle();
  ok(await res() === 'https://example.com/?utm_source=a&utm_medium=b&utm_campaign=c', 'bare domain: ' + await res());

  // bad urls
  for (const [u, frag] of [['mailto:a@b.com','Only http'], ['ftp://x.com/a','Only http'], ['not a url','spaces'], ['http://abc','full domain'], ['javascript:alert(1)','Only http']]) {
    await set('url', u); await $('url').blur(); await settle();
    const e = await $('e-url').textContent();
    ok(e.includes(frag) && await res() === '', `bad url "${u}" -> ${e}`);
  }

  // spaces, hyphen, caps warn when lowercase off
  await set('url','https://example.com/p'); await $('lower').uncheck(); await $('space').selectOption('-');
  await set('campaign','Black Friday  2026'); await settle();
  ok((await res()).endsWith('utm_campaign=Black-Friday-2026'), 'hyphen replace: ' + await res());
  ok((await warns()).includes('capital letters'), 'caps warning');
  await $('space').selectOption('keep'); await settle();
  ok((await res()).endsWith('utm_campaign=Black%20Friday%20%202026'), 'keep spaces encoded: ' + await res());
  ok((await warns()).includes('spaces'), 'spaces warning');
  await $('lower').check(); await $('space').selectOption('_'); await settle();
  ok((await res()).endsWith('utm_campaign=black_friday_2026'), 'underscore+lower: ' + await res());
  ok(!(await warns()).includes('capital'), 'no caps warning when lowercase on');

  // encoding and email
  await set('campaign','a&b=c#d?e'); await set('content','jane@example.com'); await settle();
  ok((await res()).includes('utm_campaign=a%26b%3Dc%23d%3Fe'), 'percent encoding: ' + await res());
  ok((await warns()).includes('email address'), 'email warning');
  await set('content','café ünï'); await settle();
  ok((await res()).includes('utm_content=caf%C3%A9_%C3%BCn%C3%AF'), 'unicode: ' + await res());
  await set('content','{campaignid}'); await settle();
  ok((await res()).includes('utm_content={campaignid}'), 'placeholder kept');
  await set('content',''); await set('term','call 415 555 0100'); await settle();
  ok((await warns()).includes('phone'), 'phone warning');
  await set('term','');

  // advanced
  await page.locator('#utb-root summary').click();
  await set('platform','Search Ads 360'); await set('tactic','prospecting'); await set('format','video'); await set('id','123'); await set('campaign','x'); await settle();
  ok((await res()).endsWith('utm_campaign=x&utm_id=123&utm_source_platform=search_ads_360&utm_creative_format=video&utm_marketing_tactic=prospecting'), 'advanced order: ' + await res());

  // presets
  await $('clear').click(); await settle();
  ok(await res() === '' && await $('url').inputValue() === '', 'clear resets');
  await page.locator('#utb-chips button', { hasText: 'LinkedIn Ads' }).click(); await settle();
  ok(await $('source').inputValue() === 'linkedin' && await $('medium').inputValue() === 'paid_social', 'preset fills');
  ok(await page.evaluate(() => document.activeElement.id) === 'utb-campaign', 'preset focuses campaign');

  // blocked copy shows errors
  await $('copy').click({force:true}); await settle();
  ok((await $('e-url').textContent()).length > 0 && await page.evaluate(() => document.activeElement.id) === 'utb-url', 'copy while incomplete shows error and focuses URL');
  await $('url').fill('example.com/x'); await $('campaign').fill('q4'); await settle();
  await $('copy').click({force:true}); await settle();
  ok((await $('copy').textContent()).trim() === 'Copied', 'copy button confirms');
  ok(await page.evaluate(() => navigator.clipboard.readText()) === 'https://example.com/x?utm_source=linkedin&utm_medium=paid_social&utm_campaign=q4', 'clipboard content');
  ok(await page.locator('#utb-recent-list button').count() === 1, 'recent saved');
  // inconsistency with recent
  await $('lower').uncheck(); await set('source','LinkedIn'); await settle();
  ok((await warns()).includes('recent links use'), 'recent casing warning: ' + await warns());
  await $('lower').check();

  // open new tab
  await set('source','linkedin'); await settle();
  const popP = ctx.waitForEvent('page', { timeout: 3000 }).catch(() => null);
  await $('open').click(); const pop = await popP; ok(!!pop, 'open in new tab opens page'); if (pop) await pop.close();

  // bulk
  await $('m-bulk').click();
  await $('bulk').fill('example.com/a\nhttps://example.com/b?utm_source=zzz&k=v#h\n\nmailto:x@y.com\n  http://localhost:3000/z  ');
  await settle();
  const b = (await $('bresult').inputValue()).split('\n');
  ok(b.length === 3 && b[0] === 'https://example.com/a?utm_source=linkedin&utm_medium=paid_social&utm_campaign=q4' && b[1] === 'https://example.com/b?k=v&utm_source=linkedin&utm_medium=paid_social&utm_campaign=q4#h' && b[2].startsWith('http://localhost:3000/z?'), 'bulk outputs: ' + JSON.stringify(b));
  ok((await status()).startsWith('3 of 4 links ready'), 'bulk status: ' + await status());
  ok((await $('issues').textContent()).includes('Line 5') === false && (await $('issues').textContent()).includes('Line 4'), 'bulk issues mention line 4: ' + await $('issues').textContent());
  const dl = page.waitForEvent('download');
  await $('csv').click(); const d = await dl;
  const csv = fs.readFileSync(await d.path(), 'utf8');
  ok(d.suggestedFilename() === 'utm-links.csv' && csv.includes('"error"') && csv.split('\r\n').length === 6, 'csv download: ' + d.suggestedFilename());
  await $('copyall').click(); await settle();
  ok((await page.evaluate(() => navigator.clipboard.readText())).split('\n').length === 3, 'copy all');
  // 51 lines
  await $('bulk').fill(Array.from({ length: 53 }, (_, i) => 'example.com/p' + i).join('\n')); await settle();
  ok((await $('bresult').inputValue()).split('\n').length === 50 && (await status()).includes('Only the first 50'), 'bulk cap 50: ' + await status());
  // bulk missing params
  await $('clear').click(); await $('bulk').fill('example.com'); await settle();
  ok((await status()).startsWith('Still needed'), 'bulk needs params');
  // csv injection
  await $('source').fill('s'); await $('medium').fill('m'); await $('campaign').fill('c'); await $('bulk').fill('=cmd|x\nexample.com'); await settle();
  const dl2 = page.waitForEvent('download'); await $('csv').click(); const csv2 = fs.readFileSync(await (await dl2).path(), 'utf8');
  ok(csv2.includes('"\'=cmd|x"'), 'csv formula guarded');

  // keyboard focus visibility
  await page.goto(URL_); await $('m-single').focus();
  let bad = 0, n = 0;
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const o = await page.evaluate(() => { const e = document.activeElement; if (!e || !e.id || !e.id.startsWith('utb-')) return null; const c = getComputedStyle(e); return { id: e.id, w: c.outlineWidth, s: c.outlineStyle }; });
    if (o) { n++; if (o.s === 'none' || parseFloat(o.w) < 2) { bad++; console.log('no focus ring', o); } }
  }
  ok(n >= 15 && bad === 0, `tab focus ring on ${n} controls, ${bad} bad`);

  // layouts
  for (const [w, h, name] of [[360, 800, '360'], [390, 844, '390']]) {
    await page.setViewportSize({ width: w, height: h }); await page.goto(URL_); await $('example').click(); await settle();
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= w, `no horizontal scroll at ${w}: ${sw}`);
    await page.screenshot({ path: path.join(__dirname, `shots/${name}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(URL_);
  ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 1280, 'no horizontal scroll at 1280');
  ok(errs.length === 0, 'no console errors ' + errs.join('|'));
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
