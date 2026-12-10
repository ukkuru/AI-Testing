const {chromium}=require('playwright');
const path=require('path');
const url='file://'+path.resolve(__dirname,'../../out/seo-cost-calculator.preview.html');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
(async()=>{
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']});
const p=await ctx.newPage();const errs=[];
p.on('console',m=>{if(m.type()==='error'&&!/font|net::|Failed to load/i.test(m.text()))errs.push(m.text())});
p.on('pageerror',e=>errs.push(String(e)));
await p.goto(url);await p.waitForTimeout(300);
const res=()=>p.innerText('#sc-res');
const set=async(k,f,v)=>{await p.fill(`#sc-${k}-${f}`,v)};
const wait=()=>p.waitForTimeout(350);
const cell=async(label,col)=>p.evaluate(([l,c])=>{const r=[...document.querySelectorAll('#sc-res table tbody tr')].find(t=>t.querySelector('th')&&t.querySelector('th').textContent===l);return r?r.children[c].childNodes[0].textContent:null},[label,col]);
ok((await res()).includes('Start here'),'empty state');
// 1 simple known case: 10 articles at 100, tech 500, tools 100 => 1600/mo; ramp 0; visits 1000; 5%; 20%; value 1000 => per month 10 customers? 1000*.05*.2=10 *1000=10000
for(const [f,v] of Object.entries({articles:'10',cpa:'100',tech:'500',tools:'100',ramp:'0',visits:'1000',v2l:'5',l2c:'20',value:'1000'}))await set('a',f,v);
await p.fill('#sc-hor','6');await wait();
ok(await cell('Monthly spend',1)==='$1,600','monthly spend '+await cell('Monthly spend',1));
ok(await cell('Total spend over the period',1)==='$9,600','total');
ok(await cell('Cost per article',1)==='$100','cpa');
ok(await cell('Estimated return',1)==='$60,000','return '+await cell('Estimated return',1));
ok(await cell('Cost per visit',1)==='$1.60','cpv '+await cell('Cost per visit',1));
ok(await cell('Cost per lead',1)==='$32.00','cpl '+await cell('Cost per lead',1));
ok(await cell('Cost per customer',1)==='$160','cpc '+await cell('Cost per customer',1));
ok(await cell('ROI percent',1)==='525%','roi '+await cell('ROI percent',1));
ok(await cell('Payback month',1)==='Month 1','payback '+await cell('Payback month',1));
ok(await cell('Cost per lead',2)==='n/a','B blank shows n/a');
// 2 hourly path and ramp
await set('a','cpa','');await set('a','rate','50');await set('a','hours','4');await set('a','ramp','4');await wait();
ok(await cell('Cost per article',1)==='$200','hourly cost per article '+await cell('Cost per article',1));
// ramp 4: visits 250,500,750,1000,1000,1000 =4500 ; return = 4500*.05*.2*1000=45000 ; spend=(2000+600)*6=15600
ok(await cell('Estimated return',1)==='$45,000','ramp return '+await cell('Estimated return',1));
ok(await cell('Total spend over the period',1)==='$15,600','ramp spend');
// payback: monthly return 2500,5000,7500,10000... cost 2600/mo: m1 2500<2600; m2 7500>=5200 => Month 2
ok(await cell('Payback month',1)==='Month 2','ramp payback '+await cell('Payback month',1));
// 3 never pays back
await set('a','value','10');await wait();
ok((await cell('Payback month',1)).startsWith('Not in 6'),'no payback '+await cell('Payback month',1));
// 4 zero articles, zero visits
await set('a','articles','0');await set('a','visits','0');await wait();
let t=await res();ok(!/NaN|Infinity|undefined/.test(t),'no NaN with zeros');
ok(await cell('Cost per article',1)==='n/a','cpa n/a');
// 5 bad input
await set('a','tech','abc');await wait();
ok((await p.innerText('#sc-a-tech-e')).includes('Enter a number'),'bad text error');
await set('a','tech','-5');await wait();
ok((await p.innerText('#sc-a-tech-e')).includes('positive'),'negative error');
await set('a','v2l','150');await wait();
ok((await p.innerText('#sc-a-v2l-e')).includes('0 to 100'),'percent over 100');
await set('a','ramp','2.5');await wait();
ok((await p.innerText('#sc-a-ramp-e')).includes('whole'),'ramp decimal');
await p.fill('#sc-hor','0');await wait();
ok((await res()).includes('Results are paused'),'horizon 0');
await p.fill('#sc-hor','999');await wait();
ok((await p.innerText('#sc-hor-e')).length>0,'horizon 999 error');
await p.fill('#sc-hor','');await wait();ok((await res()).includes('paused'),'horizon blank');
// 6 example
await p.click('#sc-ex');await wait();
t=await res();ok(!/NaN|Infinity|undefined/.test(t),'example no NaN');
ok(await p.locator('#sc-res svg').count()===2,'two charts');
ok((await p.getAttribute('#sc-res svg','aria-label')).includes('cumulative'),'svg alt');
console.log(await cell('Payback month',1),await cell('Payback month',2),await cell('ROI percent',1),await cell('ROI percent',2));
await p.screenshot({path:'shots/desktop.png',fullPage:true});
// copy
await p.click('#sc-copy');await p.waitForTimeout(200);
ok((await p.innerText('#sc-cs'))==='Copied','copied status');
const clip=await p.evaluate(()=>navigator.clipboard.readText());
ok(clip.includes('IN HOUSE')&&clip.includes('AGENCY')&&clip.includes('not a quote'),'clipboard content');
// clear
await p.click('#sc-clear');await wait();
ok((await res()).includes('Start here'),'clear resets');
ok((await p.inputValue('#sc-a-articles'))==='','cleared field');
await p.click('#sc-copy');ok((await p.innerText('#sc-cs')).includes('Nothing to copy'),'copy empty');
// comma and decimal input
await p.fill('#sc-a-tech','1,200.50');await p.fill('#sc-a-articles','2');await p.fill('#sc-a-cpa','99.5');await wait();
ok(await cell('Monthly spend',1)==='$1,400','comma parse '+await cell('Monthly spend',1));
// tab focus
await p.click('#sc-clear');await p.keyboard.press('Tab');
const fo=await p.evaluate(()=>{const e=document.activeElement;const s=getComputedStyle(e);return [e.id,s.outlineStyle,s.outlineWidth]});
console.log('focus',fo);ok(fo[1]!=='none'&&parseFloat(fo[2])>=2,'focus ring');
let n=0;const seen=new Set();for(let i=0;i<40;i++){await p.keyboard.press('Tab');seen.add(await p.evaluate(()=>document.activeElement.id));}
ok(seen.size>=24,'tab order reaches many controls '+seen.size);
// mobile
const m=await b.newContext({viewport:{width:390,height:844}});const q=await m.newPage();
await q.goto(url);await q.click('#sc-ex');await q.waitForTimeout(400);
const ov=await q.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);ok(ov[0]<=ov[1],'no h scroll 390 '+ov);
await q.screenshot({path:'shots/mobile.png',fullPage:true});
const m3=await b.newContext({viewport:{width:360,height:800}});const r=await m3.newPage();await r.goto(url);await r.click('#sc-ex');await r.waitForTimeout(400);
const o3=await r.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);ok(o3[0]<=o3[1],'no h scroll 360 '+o3);
ok(errs.length===0,'console errors: '+errs.join('|'));
await b.close();console.log(fails?'FAILURES '+fails:'ALL PASS');
})();
