const viewport={width:864,height:1152};
const clip={x:0,y:0,...viewport};
async function prepareReal(page,job) {
 await page.getByText(job.label,{exact:true}).first().waitFor({timeout:20000}).catch(()=>{});
 await page.waitForTimeout(1200);
 const result=await page.evaluate(({label,teams})=>{
  const body=document.body.innerText.replace(/\bWAS\b/g,'WSH').replace(/\bJAC\b/g,'JAX');
  const header=Array.from(document.querySelectorAll('div,span,h1,h2,h3')).find(n=>n.innerText?.trim()===label&&n.getBoundingClientRect().width);
  const box=header?.getBoundingClientRect();
  if(!body.includes(label)&&!(teams.every(t=>body.includes(t))&&body.includes('Feed')))return {error:'Game was not confirmed on Real.'};
  if(/Sign up or Log in|Login with Real Pro|Start using Real/i.test(body))return {error:'Real needs sign-in on the Mac.'};
  let pane=header;
  while(pane&&pane.parentElement&&pane.getBoundingClientRect().height<500)pane=pane.parentElement;
  const r=pane?.getBoundingClientRect();
  if(r&&r.width>=400&&r.width<860&&box?.x<850){
   const z=864/r.width;
   document.body.style.transformOrigin='0 0';
   document.body.style.transform='translate('+(-r.x*z)+'px,0px) scale('+z+')';
  }
  return {ok:true};
 },job);
 if(result.error&&!process.env.PAIR_PUBLIC_TEST)throw Error(result.error);
 return result;
}
async function prepareMarket(page,nfl=false){
 const heading=page.locator('h2').filter({hasText:nfl?/^\s*Touchdowns\s*$/i:/^\s*Goalscorer\s*$/}).first();
 await heading.waitFor({timeout:45000});
 await heading.evaluate(h=>h.scrollIntoView({block:'center',behavior:'instant'}));
 const group=heading.locator('..');
 const expand=group.getByText('Show more',{exact:true});
 await expand.first().waitFor({timeout:10000}).catch(()=>{});
 // Scope expansion to the Goalscorer accordion. Never interact with price controls.
 if(await expand.count()){
   await expand.first().evaluate(el=>{
     const control=el.closest('button');
     if(control?.innerText.trim()==='Show more')control.click();
   });
   await group.getByText('Show less',{exact:true}).first().waitFor({timeout:25000});
 }
 await page.waitForTimeout(1300);
 await page.addStyleTag({content:[
 'body[data-focus] * {visibility:hidden!important}',
 'body[data-focus] [data-goals],body[data-focus] [data-goals] * {visibility:visible!important;content-visibility:visible!important;animation:none!important;transition:none!important}',
 '[data-goals]{position:fixed!important;inset:0 auto auto 0!important;z-index:2147483647!important;background:var(--color-background-base,white);padding:0 14px!important;width:1290px!important;transform-origin:top left!important}',
 '[data-goals] [data-list]{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;column-gap:22px!important;align-items:center!important}',
 '[data-list]>div>div{padding-top:2px!important;padding-bottom:2px!important}',
 '[data-list] .list-item-hover{min-height:52px!important;margin-top:0!important;margin-bottom:0!important;padding-block:0!important}',
 '[data-list]>div:not(:has(.list-item-hover)){display:none!important}',
 '[data-goals] h2{font-size:22px!important}',
 '[data-goals] [data-list] img{opacity:1!important}'
 ].join('\n')});
 return fit(page,nfl);
}
async function fit(page,nfl=false){
 return page.evaluate(({width,height,nfl})=>{
  const h=[...document.querySelectorAll('h2')].find(el=>el.textContent.trim()===(nfl?'Touchdowns':'Goalscorer'));
  if(!h)throw Error('Scorer section not found.');
  const group=h.parentElement;
  if(nfl&&!/Anytime Touchdown/i.test(group.innerText))throw Error('Anytime touchdown panel unavailable.');
  if([...group.querySelectorAll('button')].some(el=>el.textContent.trim()==='Show more'))throw Error('Goalscorer list is collapsed.');
  const rows=[...group.querySelectorAll('.list-item-hover')];
  const list=[...group.querySelectorAll('div')].find(el=>el.children.length>=rows.length&&[...el.children].filter(n=>n.querySelector('.list-item-hover')).length===rows.length);
  if(!list||!rows.length)throw Error('No player lines found.');
  if(rows.length<=3&&!group.innerText.includes('Show less'))throw Error('Waiting for full scorer list.');
  document.body.dataset.focus='yes';group.dataset.goals='yes';list.dataset.list='yes';
  group.style.backgroundColor='white';group.style.color='#121722';
  for(const row of rows){
    for(const btn of row.querySelectorAll('button')){
     if(/^(Yes|No)\b/.test(btn.textContent.trim())){
      btn.style.setProperty('width','96px','important');btn.style.setProperty('min-width','76px','important');
     }
    }
  }
  const scale=Math.min(width/group.offsetWidth,(height-6)/group.offsetHeight);
  group.style.transform='scale('+scale+')';
  const r=group.getBoundingClientRect();
  if(Math.abs(r.x)>1||Math.abs(r.y)>1)group.style.transform='translate('+(-r.x)+'px,'+(-r.y)+'px) scale('+scale+')';
  const bounds=rows.map(r=>r.getBoundingClientRect());
  if(bounds.some(b=>!b.height||b.bottom>height+1||b.y<0||b.left< -1||b.right>width+1))throw Error('Some player lines are outside the frame.');
  return {players:rows.length,zoom:Math.round(scale*100)};
 },{...viewport,nfl});
}
module.exports={prepareReal,prepareMarket,fit,viewport,clip};

