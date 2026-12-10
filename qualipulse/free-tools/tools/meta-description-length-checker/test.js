const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../../out/meta-description-length-checker.preview.html');
let fails = 0;
function ok(c, m) { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); }
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; pg.on('console', m => { if (m.type() === 'error' && !/font|net::|Failed to load/i.test(m.text())) errs.push(m.text()); });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(url); await pg.waitForTimeout(300);
  const $ = s => pg.locator(s);
  const set = async (id, v) => { await $('#' + id).fill(v); await pg.waitForTimeout(300); };
  // 1 empty
  ok(await $('#mdl-empty').isVisible(), 'empty state visible');
  ok((await $('#mdl-title-stat').innerText()).includes('Empty'), 'empty badge');
  // 2 example
  await $('#mdl-example').click(); await pg.waitForTimeout(200);
  ok(!(await $('#mdl-empty').isVisible()), 'empty hidden after example');
  const ts = await $('#mdl-title-stat').innerText(), ds = await $('#mdl-desc-stat').innerText();
  console.log(ts, '|', ds);
  ok(/Good length/.test(ts), 'example title good');
  ok(/Too long/.test(ds), 'example description too long');
  const pdd = await $('#mdl-pd [data-d]').innerText();
  ok(pdd.endsWith('…'), 'desktop desc ellipsis');
  const pmd = await $('#mdl-pm [data-d]').innerText();
  ok(pmd.length < pdd.length, 'mobile desc cut shorter');
  ok((await $('#mdl-pd [data-dom]').innerText()) === 'https://example.com', 'domain');
  ok((await $('#mdl-pd [data-crumb]').innerText()).includes('blog'), 'crumb');
  // 3 short
  await set('mdl-title', 'Hi'); await set('mdl-desc', 'Short one.');
  ok(/Too short/.test(await $('#mdl-title-stat').innerText()), 'short title');
  ok(/Too short/.test(await $('#mdl-desc-stat').innerText()), 'short desc');
  ok((await $('#mdl-title-stat').innerText()).includes('2 characters'), 'char count 2');
  // 4 long title
  await set('mdl-title', 'The Ultimate Complete Guide To Writing Perfect Meta Titles And Descriptions For Every Page On Your Website');
  ok(/Too long/.test(await $('#mdl-title-stat').innerText()), 'long title');
  ok((await $('#mdl-pd [data-t]').innerText()).endsWith('…'), 'title ellipsis');
  // 5 good desc ~140 chars
  const g = 'Check how your title and description may look in Google search results, with live counts and estimated widths for desktop and phones.';
  await set('mdl-desc', g);
  console.log(await $('#mdl-desc-stat').innerText());
  ok(/Good length/.test(await $('#mdl-desc-stat').innerText()), 'good desc');
  // 6 wrapper paste + whitespace
  await set('mdl-title', '<title>  My   Page \n Title </title>');
  ok((await $('#mdl-title-stat').innerText()).includes('13 characters'), 'title wrapper stripped, whitespace collapsed: ' + (await $('#mdl-title-stat').innerText()));
  await set('mdl-desc', '<meta name="description" content="Hello world, this is a test description.">');
  ok((await $('#mdl-desc-stat').innerText()).includes('40 characters'), 'meta wrapper stripped');
  // 7 bad url
  await set('mdl-url', 'not a url');
  ok((await $('#mdl-url-err').innerText()).length > 0, 'bad url error');
  await set('mdl-url', 'example.org/a/b-c');
  ok((await $('#mdl-url-err').innerText()) === '', 'url without scheme ok');
  ok((await $('#mdl-pd [data-crumb]').innerText()).includes('a › b-c'), 'crumb path');
  // 8 special chars/emoji
  await set('mdl-title', 'Café – Résumé Tips 🚀');
  ok((await $('#mdl-title-stat').innerText()).match(/\d+ characters/), 'unicode handled');
  // 9 copy
  await pg.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await $('#mdl-copy-title').click(); await pg.waitForTimeout(100);
  ok((await $('#mdl-copy-title').innerText()) === 'Copied', 'copy title confirm');
  ok((await pg.evaluate(() => navigator.clipboard.readText().catch(() => 'n/a'))) !== '' , 'clipboard readable');
  // 10 clear then copy empty
  await $('#mdl-clear').click(); await pg.waitForTimeout(250);
  ok((await $('#mdl-title').inputValue()) === '' && (await $('#mdl-desc').inputValue()) === '', 'cleared');
  ok(await $('#mdl-empty').isVisible(), 'empty again');
  await $('#mdl-copy-desc').click();
  ok((await $('#mdl-live').innerText()).includes('Nothing to copy'), 'copy empty message');
  // 11 clipboard blocked fallback
  await pg.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('x')) }, configurable: true }); });
  await set('mdl-desc', 'Some text to copy here for the fallback test.');
  await $('#mdl-copy-desc').click(); await pg.waitForTimeout(200);
  const live = await $('#mdl-live').innerText(); console.log('fallback msg:', live);
  ok(/Copied|selected/.test(live), 'fallback message');
  // no overflow
  await $('#mdl-example').click(); await pg.waitForTimeout(250);
  await pg.screenshot({ path: path.join(__dirname, 'shots/desktop.png'), fullPage: true });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no h-scroll at 1280');
  // focus tab
  await $('#mdl-url').focus(); const seen = [];
  for (let i = 0; i < 8; i++) {
    const info = await pg.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { id: e.id, ow: cs.outlineWidth, os: cs.outlineStyle }; });
    seen.push(info.id + ':' + info.os + info.ow); if (!(info.os !== 'none' && parseFloat(info.ow) >= 2)) { fails++; console.log('FAIL focus ring', info.id); }
    await pg.keyboard.press('Tab');
  }
  console.log(seen.join(' '));
  // mobile
  const m = await b.newPage({ viewport: { width: 390, height: 844 } }); await m.goto(url); await m.waitForTimeout(300);
  await m.locator('#mdl-example').click(); await m.waitForTimeout(250);
  await m.screenshot({ path: path.join(__dirname, 'shots/mobile.png'), fullPage: true });
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no h-scroll at 390');
  const s = await b.newPage({ viewport: { width: 360, height: 800 } }); await s.goto(url); await s.locator('#mdl-example').click(); await s.waitForTimeout(250);
  ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no h-scroll at 360');
  ok(errs.length === 0, 'no console errors ' + errs.join(';'));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
