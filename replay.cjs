// Rolling JPEG pairs, keyed by the host capture timestamp. Never written to disk.
const https=require('node:https');
const WINDOW=125000;
const BUDGET=384*1024*1024;
module.exports=function replay(remote,token){
 const streams=new Map();
 let bytes=0,refreshing=false;
 function get(path){
  return new Promise((resolve,reject)=>{
   const req=https.get({...remote,path,headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(9500)},r=>{
    if(r.statusCode!==200){r.resume();reject(Error('Unavailable'));return}
    const pieces=[];let count=0;
    r.on('error',reject);
    r.on('data',b=>{count+=b.length;if(count>6000000)r.destroy(Error('Oversize frame'));else pieces.push(b)});
    r.on('end',()=>resolve({headers:r.headers,bytes:Buffer.concat(pieces)}));
   });
   req.on('error',reject);
  });
 }
 function prune(s,cutoff){
  while(s.frames.length&&s.frames[0].time<cutoff)bytes-=s.frames.shift().bytes.length;
 }
 function bound(){
  while(bytes>BUDGET){
   const s=[...streams.values()].sort((a,b)=>b.frames.length-a.frames.length)[0];
   if(!s||s.frames.length<3)break;
   // Thin the busiest history first, preserving the oldest and newest samples.
   s.frames=s.frames.filter((x,i,a)=>{
    if(i%2===0||i===a.length-1)return true;
    bytes-=x.bytes.length;return false;
   });
  }
 }
 async function sample(s){
  s.busy=true;
  const start=Date.now();
  try{
   const r=await get('/live/'+s.key);
   const time=Number(r.headers['x-time']),split=Number(r.headers['x-left-size']);
   if(!s.active||!Number.isFinite(time)||!(split>0&&split<r.bytes.length))return;
   if(time<=(s.frames.at(-1)?.time||0))return;
   s.frames.push({bytes:r.bytes,time,split});bytes+=r.bytes.length;
   s.updated=Date.now();prune(s,time-WINDOW);bound();
  }catch{}finally{s.busy=false;s.next=Math.max(Date.now()+30,start+s.interval)}
 }
 function poll(){
  const now=Date.now();
  for(const [key,s] of streams){
   if(now-s.seen>18000)s.active=false;
   if(!s.active){
    if(now-s.seen>WINDOW){prune(s,Infinity);streams.delete(key)}
    continue;
   }
   if(!s.busy&&now>=s.next)sample(s);
  }
 }
 async function sync(){
  if(refreshing)return;refreshing=true;
  try{
   const r=JSON.parse((await get('/api/status')).bytes);
   const active=r.games.filter(g=>g.live&&g.state==='recording'&&/^\d+$/.test(g.key));
   for(const s of streams.values())s.active=false;
   for(const g of active){
    let s=streams.get(g.key);
    if(!s){s={key:g.key,frames:[],next:0};streams.set(g.key,s)}
    if(s.started!==g.started){prune(s,Infinity);s.started=g.started}
    s.seen=Date.now();s.active=true;
    s.interval=active.length>4?Math.max(950,active.length*115):g.fps===1?900:450;
   }
   poll();
  }catch{}finally{refreshing=false}
 }
 setInterval(poll,50).unref();setInterval(sync,2800).unref();sync();
 return function serve(req,res){
  const m=/^\/(live|replay)\/(\d+)(?:\/(\d{1,16}|now|window))?$/.exec(req.url);
  if(!m||req.method!=='GET')return false;
  const s=streams.get(m[2]),a=s?.frames;
  const live=m[1]==='live';
  if(!a?.length||(live&&(!s.active||Date.now()-s.updated>10000))){
   if(live)return false;
   res.writeHead(404,{'Cache-Control':'no-store'});res.end();return true;
  }
  const newest=a.at(-1).time,first=Math.max(a[0].time,newest-120000);
  const headers={'Cache-Control':'no-store','X-First':first,'X-Last':newest,'X-Stream':s.active?'live':'ended','X-Age':Date.now()-s.updated};
  if(m[3]==='window'){res.writeHead(204,headers);res.end();return true}
  const time=Number(m[3])||newest;
  const frame=a.findLast(f=>f.time<=time)||a[0];
  res.writeHead(200,{...headers,'Content-Type':'application/octet-stream','Content-Length':frame.bytes.length,
    'X-Time':frame.time,'X-Left-Size':frame.split});
  res.end(frame.bytes);return true;
 };
};
