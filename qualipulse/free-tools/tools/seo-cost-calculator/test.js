const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();
for (const [w,h] of [[1280,900],[390,800],[360,800]]){
 const p=await b.newPage({viewport:{width:w,height:h}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
 await p.goto('file:///home/user/AI-Testing/qualipulse/free-tools/out/seo-cost-calculator.preview.html'); await p.waitForTimeout(400);
 const tb=await p.$$eval('#sc-root input[type=text]',e=>e.filter(x=>x.offsetParent).length);
 const res0=await p.$eval('#sc-res',e=>e.innerText.length);
 const payA=await p.$eval('#sc-res',e=>e.innerText.match(/Payback month[^\n]*\n[^\n]*\n?[^\n]*/)?.[0]);
 await p.click('label:has(input[name="sc-a-writer"][value="350"])'); 
 await p.click('label:has(input[name="sc-a-visits"][value="other"])'); await p.fill('#sc-a-visits-n','abc'); const err=await p.textContent('#sc-a-visits-e');
 await p.fill('#sc-a-visits-n','8000'); const err2=await p.textContent('#sc-a-visits-e');
 await p.click('label:has(input[name="sc-cur"][value="£"])'); const money=await p.$eval('#sc-res',e=>e.innerText.includes('£'));
 await p.click('#sc-reset'); const dollar=await p.$eval('#sc-res',e=>e.innerText.includes('$'));
 const sw=await p.evaluate(()=>document.documentElement.scrollWidth);
 console.log(w,'visible textboxes',tb,'results at load',res0>200,'err',err,'|',err2,'gbp',money,'reset$',dollar,'scrollW',sw,errs);
 if(w==1280){await p.locator('#sc-root').screenshot({path:'sc.png'})}
 await p.close();}
await b.close();})();
