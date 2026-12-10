const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: [] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', m => { if (m.type() === 'error' && !/font|net::|Failed to load/i.test(m.text())) errs.push(m.text()); });
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '../../out/faq-schema-generator.preview.html'));
  const W = 200;
  const out = async () => (await p.locator('#fsg-code').isVisible()) ? await p.locator('#fsg-code').textContent() : null;
  const parseOut = async () => { const t = await out(); return t && JSON.parse(t.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '')); };
  const ok = (n) => console.log('PASS', n);
  // 1 empty state
  assert(/Add at least one question/.test(await p.locator('#fsg-status').textContent())); assert(await out() === null); ok('empty state');
  // 2 example
  await p.click('#fsg-example'); await p.waitForTimeout(W);
  let j = await parseOut(); assert.equal(j['@type'], 'FAQPage'); assert.equal(j.mainEntity.length, 3); ok('faq example');
  // 3 tricky characters
  await p.click('#fsg-clear'); await p.fill('.fsg-row:nth-child(1) .fsg-q', 'What about "quotes" and </script>?'); await p.fill('.fsg-row:nth-child(1) .fsg-a', 'Line one\nLine two with <b>bold</b>, a \\ backslash & </script><script>alert(1)</script> <!-- x -->');
  await p.waitForTimeout(W);
  const raw = await out();
  assert.equal((raw.match(/<\/script>/gi) || []).length, 1, 'only closing tag at end');
  assert(!/<!--/.test(raw));
  j = await parseOut();
  assert.equal(j.mainEntity[0].name, 'What about "quotes" and </script>?');
  assert(j.mainEntity[0].acceptedAnswer.text.includes('Line one\nLine two'));
  assert(j.mainEntity[0].acceptedAnswer.text.includes('</script><script>alert(1)</script> <!-- x -->'));
  ok('escaping');
  // 4 add/remove, focus, min/max
  assert(await p.locator('.fsg-rm').first().isDisabled()); ok('remove disabled at 1');
  await p.click('#fsg-add'); await p.waitForTimeout(50);
  assert.equal(await p.evaluate(() => document.activeElement.className+document.querySelectorAll('.fsg-row').length+[...document.querySelectorAll('.fsg-row')].indexOf(document.activeElement.closest('.fsg-row'))), 'fsg-q21'); ok('focus moves to new row');
  for (let i = 0; i < 25; i++) { if (await p.locator('#fsg-add').isDisabled()) break; await p.click('#fsg-add'); }
  assert.equal(await p.locator('.fsg-row').count(), 20); assert(await p.locator('#fsg-add').isDisabled());
  assert(/Maximum of 20/.test(await p.locator('#fsg-addhint').textContent())); ok('max 20');
  // 5 validation: incomplete rows
  await p.waitForTimeout(W);
  assert(await out() === null);
  assert(/need/.test(await p.locator('#fsg-status').textContent()));
  await p.click('#fsg-copy'); await p.waitForTimeout(W);
  const msgs = await p.locator('.fsg-err').allTextContents(); assert(msgs.filter(Boolean).length > 10); assert(/Enter question/.test(msgs.join()));
  assert(await p.evaluate(() => document.activeElement.classList.contains('fsg-q')));
  ok('validation errors + focus first');
  // remove rows until 1
  for (let i = 0; i < 19; i++) await p.locator('.fsg-rm').last().click();
  assert.equal(await p.locator('.fsg-row').count(), 1); ok('remove down to 1');
  // whitespace only
  await p.fill('.fsg-q', '   '); await p.fill('.fsg-a', 'Answer'); await p.waitForTimeout(W);
  assert(await out() === null); ok('whitespace question rejected');
  // 6 Article tab keyboard
  await p.focus('#fsg-tab-faq'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(50);
  assert.equal(await p.getAttribute('#fsg-tab-art', 'aria-selected'), 'true'); assert(await p.locator('#fsg-panel-art').isVisible()); ok('tab arrow key');
  await p.click('#fsg-example'); await p.waitForTimeout(W);
  j = await parseOut(); assert.equal(j['@type'], 'Article'); assert.equal(j.datePublished, '2026-03-14'); assert.equal(j.publisher.logo.url, 'https://example.com/images/logo.png'); assert.equal(j.author.url, 'https://example.com/authors/alex-morgan'); ok('article example');
  // bad inputs
  const bad = async (id, val, re, label) => { const old = await p.inputValue(id); await p.fill(id, val); await p.locator(id).blur(); await p.waitForTimeout(W);
    assert(await out() === null, label + ' should block'); const e = await p.locator('#' + id.slice(1).replace('art-', 'x')).count(); const k = id.replace('#fsg-art-', ''); const t = await p.locator('#fsg-e-' + k).textContent(); assert(re.test(t), label + ' msg: ' + t); await p.fill(id, old); await p.waitForTimeout(W); assert(await out() !== null, label + ' restore'); ok(label); };
  await bad('#fsg-art-pageUrl', 'example.com/page', /https/, 'url without scheme');
  await bad('#fsg-art-imageUrl', 'ftp://example.com/a.jpg', /https/, 'ftp url');
  await bad('#fsg-art-imageUrl', 'https://localhost/a.jpg', /domain/, 'no dot host');
  await bad('#fsg-art-datePublished', '2026-02-30', /does not exist/, 'impossible date');
  await bad('#fsg-art-datePublished', '14/03/2026', /ISO/, 'wrong date format');
  await bad('#fsg-art-datePublished', '2026-03-14T10:00:00', /timezone/, 'time without tz');
  await bad('#fsg-art-dateModified', '2026-01-01', /earlier/, 'modified before published');
  await bad('#fsg-art-headline', '   ', /Enter the headline/, 'blank headline');
  await bad('#fsg-art-authorUrl', 'not a url', /spaces|https/, 'bad author url');
  // optional empty
  await p.fill('#fsg-art-authorUrl', ''); await p.fill('#fsg-art-logoUrl', ''); await p.waitForTimeout(W);
  j = await parseOut(); assert(!('url' in j.author)); assert(!('logo' in j.publisher)); ok('optional fields omitted');
  await p.fill('#fsg-art-dateModified', '2026-03-14T09:30:00Z'); await p.waitForTimeout(W); j = await parseOut(); assert.equal(j.dateModified, '2026-03-14T09:30:00Z'); ok('Z timezone date');
  // org author
  await p.selectOption('#fsg-art-authorType', 'Organization'); await p.waitForTimeout(W); j = await parseOut(); assert.equal(j.author['@type'], 'Organization'); ok('org author');
  // download
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#fsg-dl')]);
  assert.equal(dl.suggestedFilename(), 'article-schema.json');
  const fs = require('fs'); const fp = await dl.path(); const dj = JSON.parse(fs.readFileSync(fp, 'utf8')); assert.equal(dj['@type'], 'Article'); ok('download json');
  // copy (clipboard blocked in headless likely -> fallback must give visible text)
  await p.click('#fsg-copy'); await p.waitForTimeout(300);
  const st = await p.locator('#fsg-status').textContent(); const bt = await p.locator('#fsg-copy').textContent();
  console.log('copy feedback:', JSON.stringify(bt), '|', st); assert(/Copied|blocked/.test(st)); ok('copy feedback');
  // clear article
  await p.click('#fsg-clear'); await p.waitForTimeout(W);
  assert.equal(await p.inputValue('#fsg-art-headline'), ''); assert(/Fill in the fields/.test(await p.locator('#fsg-status').textContent())); ok('clear article');
  // faq tab retained state
  await p.click('#fsg-tab-faq'); assert.equal(await p.inputValue('.fsg-a'), 'Answer'); ok('faq state kept');
  // focus visibility on tabbing
  await p.click('#fsg-clear'); await p.focus('#fsg-tab-faq');
  const seen = []; for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); const r = await p.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return { id: e.id || e.className || e.tagName, ow: c.outlineWidth, os: c.outlineStyle, oc: c.outlineColor }; }); seen.push(r); }
  console.log(seen.map(s => s.id + ':' + s.os + ' ' + s.ow).join('\n'));
  assert(seen.filter(s => /fsg-/.test(s.id)).every(s => s.os !== 'none' && parseFloat(s.ow) >= 2)); ok('focus ring');
  // screenshots
  await p.click('#fsg-tab-faq'); await p.click('#fsg-example'); await p.waitForTimeout(W);
  await p.locator('#fsg-root').scrollIntoViewIfNeeded();
  await p.screenshot({ path: 'shots/desktop-faq.png', fullPage: true });
  await p.click('#fsg-tab-art'); await p.click('#fsg-example'); await p.waitForTimeout(W);
  await p.screenshot({ path: 'shots/desktop-article.png', fullPage: true });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth); assert(sw <= 1280, 'h-scroll desktop ' + sw);
  const m = await ctx.newPage(); await m.setViewportSize({ width: 390, height: 844 });
  await m.goto('file://' + path.resolve(__dirname, '../../out/faq-schema-generator.preview.html'));
  await m.click('#fsg-example'); await m.waitForTimeout(W);
  await m.screenshot({ path: 'shots/mobile-faq.png', fullPage: true });
  const sw2 = await m.evaluate(() => document.documentElement.scrollWidth); assert(sw2 <= 390, 'h-scroll mobile ' + sw2);
  await m.setViewportSize({ width: 360, height: 800 }); await m.click('#fsg-tab-art'); await m.click('#fsg-example'); await m.waitForTimeout(W);
  assert((await m.evaluate(() => document.documentElement.scrollWidth)) <= 360, 'h-scroll 360');
  await m.screenshot({ path: 'shots/mobile-article.png', fullPage: true });
  ok('no horizontal scroll 1280/390/360');
  assert.deepEqual(errs, [], 'console errors: ' + errs.join(' | ')); ok('no console errors');
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
