'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const half=30000;
let encoding=Promise.resolve();
// Keep compressed pairs in RAM. Encode only the windows around goals, one at a time.
function clips(job,dir,writer){
 const ring=[],pending=new Map(),saved=new Set();
 let latest=0,tail=Promise.resolve();
 function goal(hit){
  if(!job.started||hit.time<job.started||saved.has(hit.score)||job.shootout)return;
  const before=pending.get(hit.score);
  if(before&&!before.fallback)return;
  const start=hit.time-half;
  pending.set(hit.score,{...hit,frames:ring.filter(f=>f.t>=start-1000&&f.t<hit.time+half)});
  job.keepUntil=Math.max(job.keepUntil||0,hit.time+half);
 }
 function reverse(score){pending.delete(score)}
 async function write(hit){
  const {time,team,score,frames}=hit;
  if(!frames.length)return;
  const pre=Math.min(30,Math.max(0,Math.floor((time-frames[0].t)/1000)));
  const start=time-pre*1000,end=Math.min(time+half,latest+1000);
  const file=job.label.replace(' @ ','-')+'_'+new Date(start).toISOString().replace(/[:.]/g,'-')+'_'+randomUUID().slice(0,8)+'.mp4';
  const target=path.join(dir,file),temp=target+'.partial';
  const out=writer(temp,1);
  let cursor=0;
  try{
   for(let t=start;t<end;t+=1000){
    while(cursor+1<frames.length&&frames[cursor+1].t<=t)cursor++;
    await out.push(frames[cursor].pair);
   }
  }finally{await out.finish()}
  if(fs.statSync(temp).size<1024)throw Error('Empty clip');
  fs.renameSync(temp,target);
  job.onClip({file,start,hits:[{time,team,score,fallback:!!hit.fallback}],clip:true});
  job.clips=(job.clips||0)+1;
 }
 function flush(force=false){
  for(const [key,hit] of pending){
   if(!force&&latest<hit.time+half)continue;
   pending.delete(key);saved.add(key);
   tail=encoding=encoding.then(()=>write(hit)).catch(e=>{job.clipError=e.message.slice(0,130)});
  }
  return tail;
 }
 function frame(t,pair){
  latest=t;
  const f={t,pair};ring.push(f);
  while(ring.length>36||ring[0].t<t-half-1500)ring.shift();
  for(const hit of pending.values())if(t<hit.time+half)hit.frames.push(f);
  flush();
 }
 return {frame,goal,reverse,finish:()=>flush(true)};
}
module.exports={clips};

