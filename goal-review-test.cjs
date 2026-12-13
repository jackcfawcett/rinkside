'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const {chrome}=require('./capture.cjs');
const {confirm,review,match,sample,visibleRows}=require('./goal-review.cjs');
const now=Date.now();
const url='https://kalshi.com/markets/kxnhlgoal/nhl-goalscorer/kxnhlgoal-26dec12pittb';
const hit={team:'TBL',time:now-800,score:'1–1'};
const job={key:'2026020516',label:'PIT @ TBL',teams:['PIT','TBL'],started:now-30000,
 state:'recording',last:now,score:[1,1],hits:[hit],urls:['',url]};
const g={playerId:2,teamAbbrev:'TBL',firstName:{default:'Jeffrey'},lastName:{default:'Viel'},awayScore:1,homeScore:1};
const game={gameState:'LIVE',id:2026020516,awayTeam:{abbrev:'PIT',score:1},homeTeam:{abbrev:'TBL',score:1},
 goals:[{playerId:1,awayScore:1,homeScore:0,teamAbbrev:'PIT'},g]};
for(const changes of [{shootout:true},{hits:[]},{score:[1,0]},{sport:'NFL'},{stop:true},{urls:['','https://example.com']}]){
 assert.equal(confirm({...job,...changes},game,now),null);
}
for(const changes of [{gameState:'FINAL'},{id:52},{goals:[g,g]},{goals:[g]},
 {goals:[game.goals[0],{...g,teamAbbrev:'PIT'}]},{periodDescriptor:{periodType:'SO'}}]){
 assert.equal(confirm(job,{...game,...changes},now),null);
}
job.confirmedGoal=confirm(job,game,now);
assert.equal(job.confirmedGoal.player,'Jeffrey Viel');
assert.equal(match([{name:'J. Viel',cents:5}],'Jeffrey Viel'),null);
assert.equal(match([{name:'John Doe',cents:5},{name:'John Doe',cents:7}],'John Doe'),null);
assert.equal(match([{name:'José Doe',cents:49.5}],'Jose Doe'),49.5);
assert.equal(confirm(job,game,now+31000),null);
(async()=>{
 const b=await chromium.launch({executablePath:chrome,chromiumSandbox:true});
 try{
  const p=await b.newPage({viewport:{width:390,height:800}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500);
  for(const [line,price,disabled,want] of [['1','49¢','',49],['1','50¢','',null],['1','5¢','disabled',null],
     ['2','7¢','',null],['1','—','',null],['1','95¢','',null],['1','6¢','',6]]){
   await p.setContent('<div data-goals><h2>Goalscorer</h2><div class="list-item-hover">Jeffrey Viel: <span>'+line+'+</span><div>13%</div><button '+disabled+'>Yes <span>'+price+'</span></button><button>No 98¢</button></div></div>');
   assert.equal(match(await p.evaluate(visibleRows),'Jeffrey Viel'),want);
   sample(job,p,now);
   while(job.readingPrice)await new Promise(resolve=>setTimeout(resolve,10));
   assert.equal(review(job,now)?.cents??null,want);
  }
  const r=review(job,now);
  assert.equal(review(job,now+3600),null);
  assert.equal(review({...job,score:[1,0]},now),null);
  assert.equal(review({...job,confirmedGoal:null},now),null);
  console.log('Passed scorer, team, game, first goal, reversal, stale quote, website threshold and disabled row checks.');
  const state={now,checked:now,goalReview:true,limit:2,total:1,free:7e9,games:[{key:job.key,sport:'NHL',label:job.label,live:true,state:'recording',last:now,review:r}]};
  await p.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/status')return route.fulfill({json:state});
    if(path==='/api/clocks')return route.fulfill({json:{games:{},time:now}});
    const file={'/':'index.html','/multiview':'multiview.html','/player.js':'player.js'}[path];
    if(file)return route.fulfill({path:__dirname+'/'+file});
    return route.fulfill({status:404});
  });
  for(const page of ['/','/multiview']){
   await p.goto('http://127.0.0.1:47925'+page);
   const a=p.locator('.goalReviews a');
   await a.waitFor();assert.equal(await a.getAttribute('href'),url);
   assert.match(await p.locator('.goalReviews').innerText(),/Jeffrey Viel.*[\s\S]*YES 6¢/);
   assert((await a.boundingBox()).width<390);
   await p.evaluate(()=>document.querySelector('dialog').showModal());
   await p.locator('dialog .goalReviews a').waitFor();
   await p.locator('.goalReviews button').click();assert.equal(await a.count(),0);
   await p.evaluate(s=>window.showGoalReviews(s),state);assert.equal(await a.count(),0);
   await p.evaluate(s=>{s.games[0].review.player='New Player';window.showGoalReviews(s)},state);
   assert.equal(await a.count(),1);
   await p.evaluate(()=>window.showGoalReviews(null));assert.equal(await a.count(),0);
  }
  assert.deepEqual(errors,[]);
  console.log('Dashboard, multiview, player alert, link, dismissal, disconnect passed using local fixtures.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
