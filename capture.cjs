const {chromium} = require('playwright-core');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const {setTimeout: sleep} = require('node:timers/promises');
const {performance} = require('node:perf_hooks');

const encoder = process.env.PAIR_FFMPEG || path.join(__dirname,process.platform==='win32'?'ffmpeg.exe':'ffmpeg');
const chrome = process.env.PAIR_CHROME || (process.platform==='darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
    .filter(Boolean).map(base=>path.join(base,'Google','Chrome','Application','chrome.exe')).find(p=>fs.existsSync(p)));
// Send left and right JPEGs together. A single timeline keeps both panels in step.
function writer(output,fps) {
  const proc=spawn(encoder,['-hide_banner','-loglevel','error','-nostdin','-n',
    '-threads','1','-f','image2pipe','-framerate',String(fps*2),'-c:v','mjpeg','-i','pipe:0',
    '-vf','tile=2x1,format=yuv420p','-an','-c:v','libx264','-preset','ultrafast',
    '-threads','1','-crf','21','-g',String(fps*2),'-r',String(fps),
    '-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4',output],
    {windowsHide:true,stdio:['pipe','ignore','pipe']});
  let failed=false;
  proc.stderr.on('data',chunk=>console.error('Encoder:',chunk.toString().slice(0,250)));
  proc.stdin.on('error',()=>{failed=true});
  proc.on('error',()=>{failed=true});
  const closed=new Promise(resolve=>proc.once('close',code=>{failed=true;resolve(code)}));
  return {
    async push(frame) {
      if(failed||proc.stdin.destroyed) throw Error('Encoder stopped unexpectedly.');
      if(!proc.stdin.write(frame)) {
        const signal=AbortSignal.timeout(8000);
        await once(proc.stdin,'drain',{signal}).catch(()=>{throw Error('Encoder could not keep up.')});
      }
    },
    async finish() {
      proc.stdin.end();
      const timer=setTimeout(()=>proc.kill(),8000);
      const code=await closed;
      clearTimeout(timer);
      if(code!==0) throw Error('Encoding failed. Check free space and encoder support.');
    }
  };
}

const {prepareReal,prepareMarket,fit,viewport,clip}=require('./views.cjs');
const {change}=require('./football.cjs');
const goalReview=require('./goal-review.cjs');
function sameMarket(url,expected){
 const current=new URL(url),target=new URL(expected);
 return current.origin===target.origin&&current.pathname.split('/').filter(Boolean).at(-1)?.toLowerCase()===target.pathname.split('/').at(-1).toLowerCase();
}
let shared;
const data=process.env.SERVERHUB_PROJECT_DATA;
const profile=data?path.resolve(data,'../../printer-real/data/Browser'):process.env.PAIR_TEST_PROFILE;
async function startBrowser(){
 if(!profile||!fs.existsSync(profile))throw Error('The Mac Real profile is missing.');
 const context=await chromium.launchPersistentContext(profile,{executablePath:chrome,chromiumSandbox:true,
  headless:true,viewport:{width:1040,height:1240},timeout:65000,
  args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 .catch(()=>{throw Error('Could not open Real. Check that the old Printer backend is stopped.')});
 context.once('close',()=>{shared=null});
 return context;
}
async function getBrowser(){
 if(!shared)shared=startBrowser().catch(e=>{shared=null;throw e});
 return shared;
}
async function closeBrowser(){
 if(shared){const context=await shared.catch(()=>null);await context?.close().catch(()=>{});shared=null}
}
// Read only the two large scoreboard digits in the captured Real game panel.
function readScore(){
  const ok=n=>n?.isConnected&&/^\d{1,2}$/.test(n.textContent.trim());
  let pair=window.__rinkScoreNodes;
  if(!pair?.every(ok)){
    // Re-scan immediately if previously tracked nodes detached during a scoreboard re-render.
    const detached=Boolean(pair);
    window.__rinkScoreNodes=null;
    if(!detached&&performance.now()<(window.__rinkNextScan||0))return null;
    window.__rinkNextScan=performance.now()+(detached?500:3000);
    const rows=[];
    for(const n of document.querySelectorAll('div,span,b,h1,h2')){
      if(n.childElementCount||!ok(n))continue;
      const r=n.getBoundingClientRect();
      if(r.width>0&&r.height>=24&&r.top>=0&&r.bottom<330&&r.x>=0&&r.right<=864&&parseFloat(getComputedStyle(n).fontSize)>=25)
        rows.push({node:n,x:r.x+r.width/2,y:r.top});
    }
    const left=rows.filter(r=>r.x<300),right=rows.filter(r=>r.x>485);
    if(left.length!==1||right.length!==1||Math.abs(left[0].y-right[0].y)>4)return null;
    window.__rinkScoreNodes=pair=[left[0].node,right[0].node];
  }
  return pair.map(n=>Number(n.textContent.trim()));
}
async function capture(job,dir) {
 let left,right,publicContext;
 const clips=require('./clips.cjs').clips(job,dir,writer);
 job.fallback=hit=>clips.goal({...hit,fallback:true});
 try {
  const ctx=await getBrowser();
  if(job.stop)return;
  left=await ctx.newPage();
  publicContext=await ctx.browser().newContext({viewport:{width:1440,height:1300},colorScheme:'light',acceptDownloads:false});
  right=await publicContext.newPage();
  job.cancelLoad=()=>Promise.allSettled([left.close(),publicContext.close()]);
  if(job.stop)return;
  async function open(p,i){
   const response=await p.goto(job.urls[i],{waitUntil:'domcontentloaded',timeout:65000});
   if(!response?.ok())throw Error((i?'Kalshi':'Real')+' page failed to load.');
  }
  await Promise.all([open(left,0),open(right,1)]);
  const [,stats]=await Promise.all([prepareReal(left,{label:job.label,teams:job.teams}),prepareMarket(right,job.sport==='NFL')]);
  job.verified=true;
  Object.assign(job,stats);
  if(job.stop)return;
  job.onConfirmed=()=>{
    if(!job.stop&&right&&!right.isClosed())goalReview.sample(job,right,Date.now());
  };
  let checked=0;
  async function snapshot(){
   if(new URL(left.url()).hostname!=='www.realapp.com'||!sameMarket(right.url(),job.urls[1]))throw Error('Page changed. Checking the matchup again.');
   if(Date.now()-checked>12000){
    if(await left.getByText(/Login with Real Pro|Sign up or Log in/i).first().isVisible()&&!process.env.PAIR_PUBLIC_TEST)throw Error('Real needs sign-in on the Mac.');
    Object.assign(job,await fit(right,job.sport==='NFL'));checked=Date.now();
   }
   const [pair,score]=await Promise.all([
    Promise.all([left,right].map(p=>p.screenshot({clip,type:'jpeg',quality:80,timeout:18000}))),
    left.evaluate(readScore).catch(()=>null)
   ]);
   job.pair=pair;
   job.last=Date.now();job.samples++;
   job.started ||= job.last;
   clips.frame(job.last,Buffer.concat(pair));
   if(score){
    const prev=job.score;
    if(prev){
      for(const side of [0,1]){
        const value=change(prev,score,side,job.sport==='NFL');
        if(value){
          const hit={time:job.last,score:value,team:job.teams[side]};
          if(!job.shootout){(job.hits||=[]).push(hit);clips.goal(hit)}
        }
      }
      if(score[0]<prev[0]||score[1]<prev[1]){
        clips.reverse(prev.join('–'));
        job.hits=job.hits?.filter(x=>x.score!==prev.join('–'));
      }
    }
    job.score=score;
    if(job.hits?.at(-1)?.time===job.last)job.checkScorer?.();
    goalReview.sample(job,right,job.last);
   }else{
    job.goalQuote=null;
   }
   job.frames=job.samples;
  }
  while(!job.stop){
    const start=performance.now();
    await snapshot();
    if(job.stop)break;
    job.cancelLoad=null;job.state='recording';
    await sleep(Math.max(120,1000-(performance.now()-start)));
  }
 }catch(e){
  if(!job.stop)job.error=e.message.split('\n')[0].slice(0,170);
 }finally{
  job.state='saving';job.cancelLoad=null;
  job.fallback=null;
  job.onConfirmed=null;
  await clips.finish();
  await Promise.allSettled([left?.close(),publicContext?.close()]);
  job.pair=null;
  job.state=job.error?'error':'stopped';
 }
}
module.exports={capture,closeBrowser,chrome,encoder,viewport,readScore,writer};
