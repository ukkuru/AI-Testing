const { chromium } = require('playwright');
const fs = require('fs');
const URL = 'file:///home/user/AI-Testing/qualipulse/free-tools/out/linkedin-post-formatter.preview.html';
const good = ['Most onboarding emails fail in the first line.','',
 'I rewrote 40 of ours last quarter. We kept each one short and plain.','',
 'Every email now follows one pattern:','',
 '• One clear point','• One real example from Postgres docs','• One next step','',
 'Reply rates rose after the change. We tracked it in GitHub issues for six weeks, and I shared the notes with the team.','',
 'Short lines get read. Long lines get skipped.','',
 'We also dropped the fluff. For example, we cut every greeting that took more than five words. That left room for the point itself.','',
 'Which email in your inbox would you rewrite first?'].join('\n');
const drafts = {
 good, empty: '', emojiOnly: '🚀🚀🚀',
 huge: ('Short line here. ').repeat(260),
 bannedHeavy: 'We leverage a robust, innovative, seamless platform to unlock synergy. It is really very good. Importantly, it is cutting-edge.\n\nWhat do you think?',
 longSent: 'Most teams write sentences that wander on and on without any clear stopping point because they keep adding clauses that nobody asked for and nobody needs to read today.\n\nI see it weekly.\n\nWhy?',
 noQuestion: 'Most posts end with a hard sell.\n\nI stopped doing that. We saw 3 replies.\n\n• One\n• Two\n• Three\n\nThanks for reading.',
 crlf: 'Stop guessing.\r\n\r\nWe tested 12 hooks.\r\n\r\nWhich one wins?',
 dashes: 'Most posts — and I mean most — use dashes -- badly. We saw 5 of them! YES NOW HURRY! Act now! Last chance!!! 😀🚀 #a #b #c #d https://x.com',
 weird: '     Most   teams​  fail.\t\t\n\n\n\n  I learned 3 things.   \n\nWhat now?   '
};
(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const [w, h] of [[1280, 900], [390, 844], [360, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && !/font|net::|Failed to load/i.test(m.text()) && errs.push(m.text()));
    await p.goto(URL); await p.waitForTimeout(300);
    const sc0 = await p.$eval('#lpf-score', e => e.innerText);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log(w, 'load score:', sc0.replace(/\n+/g, ' | ').slice(0, 120), '| scrollW', sw);
    if (w === 1280) {
      for (const [k, v] of Object.entries(drafts)) {
        await p.fill('#lpf-text', v);
        const s = await p.$eval('#lpf-score', e => e.innerText.replace(/\n+/g, ' | '));
        const rows = await p.$$eval('.lpf-ck summary', els => els.map(e => e.innerText.replace(/\s+/g, ' ')));
        const cnt = await p.$eval('#lpf-counts', e => e.innerText.replace(/\n+/g, ' '));
        console.log('\n[' + k + ']', s.slice(0, 110), '\n  counts:', cnt, '\n  ', rows.join('\n   '));
        if (/NaN|undefined/.test(s + rows.join())) console.log('  !!! NaN/undefined');
      }
      // toolbar tests
      await p.fill('#lpf-text', 'hello World 42');
      await p.$eval('#lpf-text', e => { e.focus(); e.setSelectionRange(0, 5); });
      await p.click('[data-lpf=bold]');
      let v = await p.$eval('#lpf-text', e => e.value);
      console.log('\nbold:', v, v === '𝐡𝐞𝐥𝐥𝐨 World 42');
      await p.click('[data-lpf=bold]');
      v = await p.$eval('#lpf-text', e => e.value); console.log('toggle back:', v === 'hello World 42');
      await p.click('[data-lpf=italic]'); v = await p.$eval('#lpf-text', e => e.value); console.log('italic:', v);
      await p.click('[data-lpf=bi]'); v = await p.$eval('#lpf-text', e => e.value); console.log('bold italic:', v);
      await p.click('[data-lpf=plain]'); v = await p.$eval('#lpf-text', e => e.value); console.log('plain:', v === 'hello World 42');
      await p.fill('#lpf-text', 'a\nb\nc');
      await p.$eval('#lpf-text', e => { e.focus(); e.setSelectionRange(0, 5); });
      await p.click('[data-lpf=bullet]'); v = await p.$eval('#lpf-text', e => e.value); console.log('bullets:', JSON.stringify(v));
      await p.click('[data-lpf=bullet]'); v = await p.$eval('#lpf-text', e => e.value); console.log('bullets off:', JSON.stringify(v));
      await p.click('[data-lpf=num]'); v = await p.$eval('#lpf-text', e => e.value); console.log('numbers:', JSON.stringify(v));
      await p.fill('#lpf-text', 'abc');
      await p.$eval('#lpf-text', e => { e.focus(); e.setSelectionRange(3, 3); });
      await p.click('[data-lpf=rule]'); v = await p.$eval('#lpf-text', e => e.value); console.log('divider:', JSON.stringify(v));
      await p.fill('#lpf-text', ''); await p.click('[data-lpf=bold]'); v = await p.$eval('#lpf-text', e => e.value); console.log('bold empty inserts:', v);
      // copy
      await p.click('#lpf-sample');
      await p.click('#lpf-copy'); await p.waitForTimeout(200);
      console.log('copy msg:', await p.textContent('#lpf-copied'));
      // preview
      await p.click('#lpf-t2');
      console.log('preview info:', await p.textContent('#lpf-pinfo'));
      await p.click('label:has(input[value=mobile])');
      console.log('mobile preview info:', await p.textContent('#lpf-pinfo'));
      await p.screenshot({ path: '/home/user/AI-Testing/qualipulse/free-tools/tools/linkedin-post-formatter/shots/preview-1280.png', fullPage: false });
      await p.click('#lpf-t1');
      // tab focus visibility
      await p.focus('#lpf-text');
      for (let i = 0; i < 4; i++) await p.keyboard.press('Tab');
      const ol = await p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return e.id + ' ' + s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor; });
      console.log('focus after tabs:', ol);
    }
    await p.click('#lpf-sample');
    const root = await p.$('#lpf-root');
    await root.screenshot({ path: `/home/user/AI-Testing/qualipulse/free-tools/tools/linkedin-post-formatter/shots/tool-${w}.png` });
    console.log(w, 'errors:', errs);
    await p.close();
  }
  await b.close();
})();
