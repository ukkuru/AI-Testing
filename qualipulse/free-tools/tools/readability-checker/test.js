const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/font|net::|Failed to load/i.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../../out/readability-checker.preview.html'));
  const set = async (t, k = '') => { await p.fill('#rc-text', t); await p.fill('#rc-kw', k); await p.waitForTimeout(400); };
  const g = id => p.textContent('#' + id);
  // empty
  ok(!(await p.isVisible('#rc-results')) && await p.isVisible('#rc-empty'), 'empty state shown');
  // simple
  await set('The cat sat on the mat. It was happy.');
  ok(await g('rc-words') === '9', 'words 9: ' + await g('rc-words'));
  ok(await g('rc-sents') === '2', 'sentences 2');
  ok(await g('rc-paras') === '1', 'paragraphs 1');
  ok(await g('rc-chars') === '37', 'chars 37: ' + await g('rc-chars'));
  ok(/^(100|9\d)\.\d$/.test(await g('rc-fre')), 'fre high ' + await g('rc-fre'));
  // abbreviations
  await set('The U.S. economy grew, e.g. in tech. Dr. Smith agreed. Costs rose 3.5% last year!');
  ok(await g('rc-sents') === '3', 'abbrev sentences 3: ' + await g('rc-sents'));
  // no punctuation
  const np = Array(40).fill('word').join(' ');
  await set(np);
  ok(await g('rc-sents') === '1' && await g('rc-words') === '40', 'no punctuation one sentence');
  ok((await p.innerHTML('#rc-view')).includes('rc-long'), 'long flagged, with badge text: ' + /Long: 40 words/.test(await p.innerHTML('#rc-view')));
  // paragraphs
  await set('One two three.\n\nFour five six.\n\nSeven eight nine.');
  ok(await g('rc-paras') === '3', 'paragraphs 3');
  // numbers only
  await set('123 456 789.');
  ok(await g('rc-words') === '3', 'numbers counted');
  // non English
  await set('Это простой русский текст. Он очень короткий.');
  ok(await p.isVisible('#rc-lang'), 'non english note shown');
  await set('Café déjà vu naïve. Über cool.');
  ok(await g('rc-words') === '6', 'accented words 6: ' + await g('rc-words'));
  // symbols only
  await set('!!! ???');
  ok(/No words/.test(await g('rc-empty')), 'symbols only handled');
  // passive
  await set('The report was written by the team. The team wrote the report. The code is tested daily.');
  ok(/About 2 passive/.test(await g('rc-passive')), 'passive 2: ' + await g('rc-passive'));
  // keyword
  await set('Apples are good. I like apples and bananas. Apples again. Pears too.', 'apples');
  ok(/3 times/.test(await g('rc-kwres')) && /not a ranking factor/.test(await g('rc-kwres')), 'keyword 3 times: ' + await g('rc-kwres'));
  await set('Apples are good.', 'zebra');
  ok(/not found/.test(await g('rc-kwres')), 'keyword not found');
  // top keywords table
  await set('Seo tools help. Seo tools save time. Seo tools are free.');
  ok((await g('rc-kwbody')).includes('seo'), 'unigram table');
  await p.click('[data-n="2"]');
  ok((await g('rc-kwbody')).includes('seo tools'), 'bigram table');
  await p.click('[data-n="3"]'); 
  ok((await g('rc-kwbody')).trim() === '' && /No phrase/.test(await g('rc-kwnone')), 'trigram none message');
  // very long
  const big = ('This is a fairly normal sentence about testing tools. ').repeat(1000);
  const t0 = Date.now();
  await p.fill('#rc-text', big); await p.waitForFunction(() => document.getElementById('rc-words').textContent !== '0', null, { timeout: 5000 });
  console.log('big render ms', Date.now() - t0, 'chars', big.length);
  ok(Date.now() - t0 < 3000, '50k chars fast');
  // example, copy, clear
  await p.click('#rc-example'); await p.waitForTimeout(400);
  ok(+(await g('rc-words')) > 100, 'example loaded');
  ok((await p.innerHTML('#rc-view')).includes('rc-long'), 'example has long sentence');
  await p.click('#rc-copy'); await p.waitForTimeout(200);
  ok(await g('rc-copied') === 'Copied', 'copy confirmation');
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok(/Readability report/.test(clip) && /Words:/.test(clip), 'clipboard has report');
  await p.click('#rc-clear'); await p.waitForTimeout(300);
  ok(await p.inputValue('#rc-text') === '' && await g('rc-words') === '0', 'clear works');
  await p.click('#rc-copy'); ok(/Nothing to copy/.test(await g('rc-copied')), 'copy empty message');
  // clipboard blocked fallback
  await p.click('#rc-example'); await p.waitForTimeout(300);
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true }); });
  await p.click('#rc-copy'); await p.waitForTimeout(300);
  ok(await p.isVisible('#rc-fbtext'), 'fallback textarea shown');
  // focus visibility
  await p.click('#rc-clear'); await p.click('#rc-text');
  const seen = [];
  for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return e.id + ':' + cs.outlineStyle + ' ' + cs.outlineWidth; })); }
  console.log(seen.join(' | '));
  ok(seen.every(s => /solid 2px/.test(s)), 'focus ring visible on tab stops');
  // screenshots
  await p.click('#rc-example'); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, 'shots/desktop.png'), fullPage: false });
  await p.locator('.rc-root').screenshot({ path: path.join(__dirname, 'shots/desktop-tool.png') });
  const m = await ctx.newPage(); await m.setViewportSize({ width: 390, height: 844 });
  await m.goto('file://' + path.resolve(__dirname, '../../out/readability-checker.preview.html'));
  await m.click('#rc-example'); await m.waitForTimeout(400);
  const sw = await m.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  ok(sw[0] <= sw[1], 'no horizontal scroll at 390: ' + sw);
  await m.locator('.rc-root').screenshot({ path: path.join(__dirname, 'shots/mobile-tool.png') });
  await m.setViewportSize({ width: 360, height: 800 });
  const sw2 = await m.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  ok(sw2[0] <= sw2[1], 'no horizontal scroll at 360: ' + sw2);
  await p.setViewportSize({ width: 1280, height: 900 });
  const sw3 = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  ok(sw3[0] <= sw3[1], 'no horizontal scroll at 1280');
  ok(errs.length === 0, 'no console errors ' + errs.join(';'));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
})();
