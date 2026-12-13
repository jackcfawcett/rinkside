const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const {clips}=require('./clips.cjs'),{writer}=require('./capture.cjs'),{inspect}=require('./archive.cjs');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'clips-test-')),start=Date.now()-120000;
const {execFileSync}=require('node:child_process');
const {encoder}=require('./capture.cjs');
const sample=color=>execFileSync(encoder,['-v','error','-f','lavfi','-i','color=c='+color+':s=864x1152','-frames:v','1','-c:v','mjpeg','-f','image2pipe','pipe:1']);
const pair=Buffer.concat([sample('black'),sample('white')]);
const saved=[],job={label:'EDM @ OTT',started:start,onClip:f=>saved.push(f)};
const clip=clips(job,dir,writer);
(async()=>{
for(let i=0;i<110;i++){
 const t=start+i*1000;
 clip.frame(t,pair);
 if(i===40||i===46)clip.goal({time:t,team:'EDM',score:i===40?'1–0':'2–0'});
 if(i===50)clip.goal({time:t,score:'2–1',team:'OTT'});
 if(i===55)clip.reverse('2–1');
 if(i===65)assert(!fs.readdirSync(dir).length);
}
await clip.finish();
assert.equal(saved.length,2,job.clipError);
for(const p of saved){const r=inspect(path.join(dir,p.file),p.file);assert.equal(r.duration,60000);assert.equal(p.hits[0].time-p.start,30000);console.log(p.file,r.duration,r.codec)}
console.log('Clip timing, overlapping goals, no idle files and reversal passed')
})()
