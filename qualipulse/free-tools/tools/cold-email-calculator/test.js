const {chromium}=require('playwright');
const path='file:///home/user/AI-Testing/qualipulse/free-tools/out/cold-email-calculator.preview.html';
const DPW={5:5,6:6,7:7};
function calc(i){const dpm=i.days*52/12,m=i.pros*i.steps,pd=Math.ceil(m/dpm),mbm=Math.ceil(pd/i.cap),d=Math.ceil(mbm/i.mpd),mb=d*i.mpd;
 return {m,pd,pw:pd*i.days,mb,d,pm:pd/mb,cost:mb*i.mp+d*i.dp/12,first:mb*i.mp+d*i.dp};}
const fmt=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
(async()=>{
 const b=await chromium.launch();let fails=0;
 const ok=(c,msg)=>{if(!c){fails++;console.log('FAIL',msg)}else console.log('ok',msg)};
 for(const [w,h,n] of [[390,844,'m390'],[360,800,'m360'],[1280,900,'d1280']]){
  const pg=await b.newPage({viewport:{width:w,height:h}});const errs=[];
  pg.on('console',m=>{if(m.type()==='error'&&!/font|net::|Failed to load/i.test(m.text()))errs.push(m.text())});pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto(path);await pg.waitForSelector('.cec-big');
  const sw=await pg.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);ok(sw,'no horizontal scroll '+w);
  await pg.screenshot({path:`/home/user/AI-Testing/qualipulse/free-tools/tools/cold-email-calculator/shots/${n}.png`,fullPage:true});
  if(n==='d1280'){
   const txt=async()=>pg.innerText('#cec-res');
   const set=async(name,v)=>pg.check(`input[name="cec-${name}"][value="${v}"]`,{force:true});
   const scen=[
    {pros:2500,steps:3,days:5,cap:30,mpd:3,warm:3,dp:12,mp:7},
    {pros:500,steps:1,days:5,cap:20,mpd:2,warm:2,dp:10,mp:6},
    {pros:10000,steps:4,days:6,cap:50,mpd:5,warm:4,dp:15,mp:12},
    {pros:1000,steps:2,days:7,cap:20,mpd:3,warm:3,dp:12,mp:7},
    {pros:5000,steps:3,days:5,cap:50,mpd:2,warm:2,dp:15,mp:6},
    {pros:7777,steps:2,days:6,cap:30,mpd:5,warm:3,dp:12.5,mp:8.25,other:true},
   ];
   for(const s of scen){
    if(s.other){await set('pros','other');await pg.fill('#cec-pros-n','7,777');await set('dom','other');await pg.fill('#cec-dom-n','12.5');await set('mbx','other');await pg.fill('#cec-mbx-n','8.25');}
    else{await set('pros',s.pros);await set('dom',s.dp);await set('mbx',s.mp);}
    await set('steps',s.steps);await set('days',s.days);await set('cap',s.cap);await set('mpd',s.mpd);await set('warm',s.warm);
    const c=calc(s),t=await txt();
    ok(t.includes('Emails per sending day\n'+c.pd.toLocaleString('en-US')),`perDay ${c.pd} for ${JSON.stringify(s)}`);
    ok(t.includes(c.m.toLocaleString('en-US')+'\n')||t.includes(c.m.toLocaleString('en-US')),'monthly '+c.m);
    ok(t.includes('about '+c.pw.toLocaleString('en-US')+' emails a week'),'week '+c.pw);
    ok(t.includes('Mailboxes\n'+c.mb)&&t.includes('Domains\n'+c.d),`mb ${c.mb} dom ${c.d}`);
    ok(t.includes(c.pm.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})),'permb '+c.pm.toFixed(1));
    ok(t.includes('$'+fmt(c.cost))&&t.includes('$'+fmt(c.first)),`cost ${fmt(c.cost)} first ${fmt(c.first)}`);
    const rows=await pg.$$eval('.cec-t tbody tr',r=>r.length);ok(rows===s.warm+1,'warm rows '+rows);
    ok(t.includes('Full volume: '+s.cap+' a day'),'full volume');
   }
   // warm schedule values for 2500 default
   await pg.click('#cec-reset');
   const t0=await txt();
   ok(t0.includes('Week 1\t5 to 13')&&t0.includes('Week 3\t22 to 30'),'warm default ramp '+t0.split('Week 1')[1]?.slice(0,30));
   ok(t0.includes('347'),'default 347 per day');
   // bad input
   await set('pros','other');await pg.fill('#cec-pros-n','abc');
   ok((await txt()).includes('paused')&&!(await txt()).includes('NaN'),'bad input paused');
   ok((await pg.textContent('#cec-pros-e')).length>0,'error beside field');
   await pg.fill('#cec-pros-n','-5');ok((await pg.textContent('#cec-pros-e')).includes('positive'),'negative msg');
   await pg.fill('#cec-pros-n','0');ok((await txt()).includes('paused'),'zero paused');
   await pg.fill('#cec-pros-n','2000000');ok((await txt()).includes('paused'),'over max paused');
   await pg.fill('#cec-pros-n','1000000');ok((await txt()).includes('paused')&&/domains/.test(await txt()),'huge needs too many domains: paused');
   await pg.fill('#cec-pros-n','100000');ok(!(await txt()).includes('paused'),'100000 ok: '+(await txt()).slice(0,60).replace(/\n/g,' '));
   await pg.fill('#cec-pros-n','');ok((await txt()).includes('paused'),'empty paused');
   // reset
   await pg.click('#cec-reset');ok((await txt()).includes('Emails per sending day\n347'),'reset restores');
   // copy
   await pg.context().grantPermissions(['clipboard-read','clipboard-write']);
   await pg.click('#cec-copy');await pg.waitForTimeout(200);
   ok((await pg.textContent('#cec-cs'))==='Copied','copied confirmation');
   const clip=await pg.evaluate(()=>navigator.clipboard.readText());ok(clip.includes('Emails per sending day: 347')&&clip.includes('Week 1: 5 to 13'),'clipboard content');
   // fallback
   await pg.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('x'))},configurable:true})});
   await pg.click('#cec-copy');await pg.waitForTimeout(200);
   ok(!(await pg.$eval('#cec-sum',e=>e.hidden)),'fallback textarea shown');
   // tab focus
   await pg.focus('#cec-reset');let seen=0;
   for(let k=0;k<12;k++){await pg.keyboard.press('Tab');const o=await pg.evaluate(()=>{const e=document.activeElement;const l=e.closest&&e.closest('label');const el=l||e;return getComputedStyle(el).outlineStyle!=='none'&&parseFloat(getComputedStyle(el).outlineWidth)>=2});if(o)seen++}
   ok(seen>=8,'focus visible on tab '+seen);
   await pg.screenshot({path:'/home/user/AI-Testing/qualipulse/free-tools/tools/cold-email-calculator/shots/d1280-final.png',fullPage:true});
  }
  ok(errs.length===0,'no console errors '+w+' '+errs.join('|'));
  await pg.close();
 }
 await b.close();console.log(fails?'FAILURES '+fails:'ALL PASS');process.exit(fails?1:0);
})();
