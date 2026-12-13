const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const {clips}=require('./clips.cjs'),{writer}=require('./capture.cjs'),{create}=require('./archive.cjs');
const base=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'record-check-')),dir=path.join(base,'videos');fs.mkdirSync(dir);
const {execFileSync}=require('node:child_process');
const {encoder}=require('./capture.cjs');
const sample=color=>execFileSync(encoder,['-v','error','-f','lavfi','-i','color=c='+color+':s=864x1152','-frames:v','1','-c:v','mjpeg','-f','image2pipe','pipe:1']);
const pair=Buffer.concat([sample('black'),sample('white')]);
const start=Date.now()-90000, key='111',jobs=new Map(),job={key,label:'EDM @ OTT',start:new Date(start).toISOString(),started:start,state:'recording',hits:[]};
const goal={time:start+41000,team:'EDM',score:'1–0'};
global.fetch=async url=>({ok:true,json:async()=>url.includes('nhle.com')?{games:[{id:111,gameState:'LIVE',awayTeam:{score:1},homeTeam:{score:0},goals:[{period:1,teamAbbrev:'EDM',name:{default:'Test'},timeInPeriod:'02:04',awayScore:1,homeScore:0}]}]}:{events:[]}});
const db=create(dir,jobs);jobs.set(key,job);db.track(job);
const clip=clips(job,dir,writer);
(async()=>{
for(let i=0;i<88;i++){
 const t=job.last=start+i*1000;clip.frame(t,pair);
 if(i===35)clip.goal({...goal,time:t,fallback:true});
 if(i===41){job.hits.push(goal);clip.goal(goal)}
}
await clip.finish();const list=db.library();assert.equal(list.length,1);const row=list[0];assert.equal(row.files.length,1);assert.equal(row.goals[0].available,true);assert.equal(row.files[0].clip,true);assert.equal(row.files[0].start,goal.time-30000);assert.equal(row.files[0].end,goal.time+30000);
assert.equal(row.goals[0].time,goal.time);jobs.clear();
const reboot=create(dir,jobs);
assert.equal(reboot.library()[0].goals[0].time,goal.time);
assert.equal(reboot.timeline(key).segments.length,1);
console.log('Passed full clip write, live library entry, screen overrides feed timing and stored clip survives restart.');
})()
