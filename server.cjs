const http=require('node:http'),https=require('node:https'),fs=require('node:fs'),path=require('node:path');

const {capture,chrome,encoder}=require('./capture.cjs');
const managed=!!process.env.SERVERHUB_PROJECT_DATA;
const data=process.env.SERVERHUB_PROJECT_DATA || process.env.PAIR_DATA || path.join(__dirname,'data');
const dir=path.join(data,'videos');
fs.mkdirSync(dir,{recursive:true,mode:0o700});
if(managed)fs.chmodSync(encoder,0o700);
const config=managed?JSON.parse(fs.readFileSync(path.join(data,'access.json'),'utf8')):null;
const port=managed?47926:Number(process.env.PAIR_PORT||47925);
function videos(){
  return fs.readdirSync(dir).filter(f=>f.endsWith('.mp4')).map(file=>{
    const s=fs.statSync(path.join(dir,file));return {file,bytes:s.size,date:s.mtimeMs}
  }).sort((a,b)=>b.date-a.date);
}
function download(req,res,file){
  check(/^[a-zA-Z0-9_.-]+\.mp4$/.test(file),'Invalid recording.');
  const p=archive.filePath(file); check(p,'Recording unavailable.');
  const size=fs.statSync(p).size;
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  const start=m?Number(m[1]):0,end=m&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  if(start>end){res.writeHead(416);return res.end()}
  const headers={'Content-Type':'video/mp4','Content-Length':end-start+1,'Accept-Ranges':'bytes',
    'Content-Disposition':'inline; filename="'+file+'"'};
  if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  res.writeHead(m?206:200,headers);
  const stream=fs.createReadStream(p,{start,end});
  stream.on('error',()=>res.destroy());res.once('close',()=>stream.destroy());stream.pipe(res);
}


const {slate,isLive,final}=require('./hockey.cjs');
const football=require('./football.cjs');
const goalReview=require('./goal-review.cjs');
const {closeBrowser}=require('./capture.cjs');
const free=()=>{const s=fs.statfsSync(dir);return s.bavail*s.bsize};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const jobs=new Map(),retry=new Map(),errors=new Map();
const archive=require('./archive.cjs').create(dir,jobs);
const ready=g=>isLive(g.state);
const settings=path.join(data,'game-limit');
let limit=Number(fs.existsSync(settings)&&fs.readFileSync(settings,'utf8'))||2;
function selected(){return football.choose(games,jobs,retry,limit)}
const pauseFile=path.join(data,'paused');
let games=[],checked=0,warning='',closing=false,paused=fs.existsSync(pauseFile);
const feeds=[{name:'NHL',fetch:slate,rows:[]},{name:'NFL',fetch:football.slate,rows:[]}];
function stop(j){
 if(j&&!j.stop){j.stop=true;j.state='saving';j.cancelLoad?.()}
}
function add(g){
 const key=g.key;
 const job={...g,state:'loading',samples:0,frames:0,created:Date.now(),fps:1};
 errors.delete(key);jobs.set(key,job);archive.track(job);
 job.run=capture(job,dir).finally(()=>{
   try{archive.register(job)}catch{} jobs.delete(key);
   if(job.error){
     errors.set(key,job.error);
     retry.set(key,Date.now()+(job.error.includes('sign-in')?180000:45000));
   }
 });
}
function reconcile(){
 const now=Date.now();
 games=feeds.flatMap(f=>now-f.checked<180000?f.rows:[]);
 warning=feeds.map(f=>f.error).filter(Boolean).join(' ');
 for(const j of jobs.values()){
   const g=games.find(g=>g.key===j.key);
   if(g)j.shootout=g.shootout;
   if(g&&final(g.state)){
     j.reviewSince ||= now;
     if(now-j.reviewSince>=(g.state==='OVER'?180000:45000)&&!(now<j.keepUntil))stop(j);
   }else j.reviewSince=null;
   if(!g||(!ready(g)&&!final(g.state))){
     j.missingSince ||= now;
     if(now-j.missingSince>120000&&!(now<j.keepUntil))stop(j);
   }else j.missingSince=null;
   if(g?.sport==='NFL'&&g.scores){
    if(j.scores?.some((v,i)=>g.scores[i]-v>=6))
      j.keepUntil=Math.max(j.keepUntil||0,now+45000);
    j.scores=g.scores;
   }
 }
 const keep=new Set(selected().map(g=>g.key));
 for(const j of jobs.values()){
   if(!keep.has(j.key)&&games.some(g=>ready(g)&&g.key===j.key)&&!(now<j.keepUntil))stop(j);
 }
}
async function poll(feed){
 if(!feed){for(const f of feeds)poll(f);return}
 if(closing||feed.busy)return;
 feed.busy=true;clearTimeout(feed.timer);
 try{
  feed.rows=await feed.fetch();feed.checked=checked=Date.now();feed.error='';
 }catch{feed.error=feed.name+' schedule unavailable. Retrying…'}
 finally{
   feed.busy=false;reconcile();
   const delay=feed.name==='NFL'&&feed.rows.some(ready)?8000:30000;
   if(!closing)feed.timer=setTimeout(()=>poll(feed),delay);
 }
}
function tick(){
 if(closing)return;
 if(fs.existsSync(path.join(data,'stop.request')))return shutdown();
 if(free()<3e9){warning='Disk almost full. Capture stopped.';jobs.forEach(stop);return}
 if(paused||free()<5e9||Date.now()-checked>180000)return;
 if(jobs.size>=limit||[...jobs.values()].some(j=>j.state==='loading'))return;
 const game=selected().find(g=>ready(g)&&g.urls.every(Boolean)&&!jobs.has(g.key)&&!(Date.now()<retry.get(g.key)));
 if(game)add(game);
}
function status(){
 const rows=selected();
 return {now:Date.now(),goalReview:true,checked,paused,limit,total:games.filter(ready).length,warning:warning||[...jobs.values()].find(j=>j.clipError)?.clipError||'',free:free(),videos:[],games:rows.map(g=>{
  const j=jobs.get(g.key);
  return {key:g.key,label:g.label,sport:g.sport||'NHL',info:g.info,tier:g.tier,scores:g.scores,period:g.period,clock:g.clock,start:g.start,live:true,state:j?.state||(paused?'paused':'waiting'),
    error:!paused?(errors.get(g.key)||(!g.urls[0]?'Waiting for Real':!g.urls[1]?'Waiting for Kalshi':null)):null,
    review:!paused&&ready(g)?goalReview.review(j,Date.now()):null,
    last:j?.last,players:j?.players,zoom:j?.zoom,frames:j?.frames,samples:j?.samples,fps:j?.fps,started:j?.started};
 })};
}
async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
 const json=(body,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body))};
 try{
  if(managed?req.headers.authorization!=='Bearer '+config.token:req.headers.host!=='127.0.0.1:'+port)return json({error:'Denied'},403);
  const route=req.url;
  if(req.method==='GET'){
   if(route==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'index.html')))}
   if(route==='/api/status')return json(status());
   if(route==='/api/library')return json(archive.library());
   if(route.startsWith('/timeline/')){const data=archive.timeline(route.slice(10));return data?json(data):json({error:'No timeline yet.'},404)}
   if(route.startsWith('/videos/'))return download(req,res,route.slice(8));
   const frame=/^\/live\/(\d+)$/.exec(route);
   if(frame){
    const j=jobs.get(frame[1]);
    if(!j?.pair)return json({error:'No frame yet.'},404);
    res.writeHead(200,{'Content-Type':'application/octet-stream','X-Left-Size':j.pair[0].length,'X-Time':j.last});
    return res.end(Buffer.concat(j.pair));
   }
  }
  if(req.method==='POST'&&req.headers['content-type']==='application/json'){
   if(/^\/api\/limit-(one|two|three|four)$/.test(route)){
     limit=['one','two','three','four'].indexOf(route.slice(11))+1;fs.writeFileSync(settings,String(limit));
     const keep=new Set(selected().map(g=>g.key));
     for(const j of jobs.values())if(!keep.has(j.key))stop(j);
     return json({ok:true,limit});
   }
   if(route==='/api/pause'){fs.writeFileSync(pauseFile,'paused');paused=true;jobs.forEach(stop);return json({ok:true})}
   if(route==='/api/resume'){
     if(fs.existsSync(pauseFile))fs.unlinkSync(pauseFile);
     paused=false;retry.clear();errors.clear();poll();return json({ok:true});
   }
  }
  return json({error:'Not found'},404);
 }catch(e){if(!res.headersSent)json({error:'Request unavailable'},400);else res.destroy()}
}
const server=managed?https.createServer({key:config.key,cert:config.cert},handler):http.createServer(handler);
server.listen(port,'127.0.0.1',()=>console.log('NHL Pair Recorder ready'));
async function shutdown(){
 if(closing)return;
 closing=true;server.close();jobs.forEach(stop);
 await Promise.allSettled([...jobs.values()].map(j=>j.run));
 await closeBrowser();process.exit(0);
}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
setInterval(tick,1000);poll();


