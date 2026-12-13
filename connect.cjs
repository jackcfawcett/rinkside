const fs=require('node:fs'),path=require('node:path'),https=require('node:https'),http=require('node:http');
const base=path.join(process.env.LOCALAPPDATA,'ServerHub','Control');
const {token,cert}=JSON.parse(fs.readFileSync(path.join(base,'pair-recorder-client.json')));
const {address}=JSON.parse(fs.readFileSync(path.join(base,'mac-node.json')));
const port=Number(process.env.RINKSIDE_PORT||47925);
const remote={hostname:address,port:47924,servername:'pair-recorder.local',ca:cert};
const pages=new Map([['/','index.html'],['/multiview','multiview.html'],['/replays','replays.html']]);
const replay=require('./replay.cjs')(remote,token);
let latest, pending, nextCheck=0;
async function clocks(){
  if(!pending&&Date.now()>=nextCheck){
    nextCheck=Date.now()+8000;
    pending=(async()=>{
      const read=async day=>{
        const r=await fetch('https://api-web.nhle.com/v1/score/'+day,{signal:AbortSignal.timeout(6500)});
        if(!r.ok)throw Error('Scoreboard unavailable');
        return r.json();
      };
      const today=await read('now');
      const boards=[today];
      if(new Date().getUTCHours()<9&&/^\d{4}-\d{2}-\d{2}$/.test(today.prevDate)){
        const prev=await read(today.prevDate).catch(()=>null);
        if(prev)boards.push(prev);
      }
      const games={};
      for(const g of boards.flatMap(b=>b.games)){
        if(!['LIVE','CRIT'].includes(g.gameState))continue;
        const p=g.periodDescriptor||{},c=g.clock||{};
        games[g.id]={period:p.number||g.period,type:p.periodType,regulation:p.maxRegulationPeriods||3,
          seconds:c.secondsRemaining,intermission:c.inIntermission,away:g.awayTeam.score,home:g.homeTeam.score};
      }
      latest={games,time:Date.now()};
    })().catch(()=>{}).finally(()=>{pending=null});
  }
  await pending;
  return latest&&Date.now()-latest.time<45000?latest:{games:{},time:0};
}
// Server Hub closes long connections after five minutes. Read bounded pieces
// over fresh connections so a full-game download can resume at its last byte.
async function video(req,res,headers){
  const range=/^bytes=(\d+)-(\d*)$/.exec(headers.range||'');
  let offset=Number(range?.[1]||0),end=range?.[2]?Number(range[2]):Infinity;
  let attempts=0,active;
  res.once('close',()=>active?.destroy());
  while(!res.destroyed&&offset<=end){
    try{
      const last=Math.min(end,offset+4194303);
      const response=await new Promise((resolve,reject)=>{
        active=https.get({...remote,agent:false,path:req.url,headers:{...headers,range:'bytes='+offset+'-'+last},timeout:30000},resolve);
        active.once('timeout',()=>active.destroy(Error('timeout'))).once('error',reject);
      });
      const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers['content-range']||'');
      if(!m||response.statusCode!==206||Number(m[1])!==offset){
        response.destroy();
        if(!res.headersSent){res.writeHead(response.statusCode===416?416:404);return res.end()}
        return res.destroy();
      }
      end=Math.min(end,Number(m[3])-1);
      if(!res.headersSent){
        const h={...response.headers,'content-length':String(end-offset+1)};
        if(range)h['content-range']='bytes '+offset+'-'+end+'/'+m[3];
        else delete h['content-range'];
        delete h.connection;
        res.writeHead(range?206:200,h);
      }
      for await(const chunk of response){
        if(res.destroyed)return;
        offset+=chunk.length;
        if(!res.write(chunk))await new Promise(resolve=>{
          const done=()=>{res.off('drain',done);res.off('close',done);resolve()};
          res.once('drain',done);res.once('close',done);
        });
      }
      attempts=0;
    }catch{
      if(++attempts>=4)return res.destroy();
      await new Promise(r=>setTimeout(r,700*attempts));
    }
  }
  res.end();
}
const s=http.createServer((req,res)=>{
  const host='127.0.0.1:'+port;
  if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=='http://'+host)||
     (req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site']))||
     !/^\/(?:multiview|replays|player\.js|api\/[a-z-]+|timeline\/[\w.-]+|live\/\d+|replay\/\d+\/(?:now|window|\d{1,16})|videos\/[\w.-]+\.mp4)?$/.test(req.url)||!['GET','POST'].includes(req.method)){
    res.writeHead(403);return res.end('Denied');
  }
  if(replay(req,res))return;
  if(req.url==='/player.js'){
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
    return fs.createReadStream(path.join(__dirname,'player.js')).on('error',()=>res.destroy()).pipe(res);
  }
  if(req.method==='GET'&&pages.has(req.url)){
    const file=path.join(__dirname,pages.get(req.url));
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
    return fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }
  if(req.url==='/api/clocks'){
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    clocks().then(data=>res.end(JSON.stringify(data)));
    return;
  }
  const headers={authorization:'Bearer '+token};
  for(const key of ['range','content-type'])if(req.headers[key])headers[key]=req.headers[key];
  if(req.method==='GET'&&req.url.startsWith('/videos/'))return video(req,res,headers);
  const upstream=https.request({...remote,
    method:req.method,path:req.url,headers,timeout:20000},reply=>{
      res.writeHead(reply.statusCode,reply.headers);
      reply.on('error',()=>res.destroy());reply.pipe(res);
  });
  upstream.once('timeout',()=>upstream.destroy());
  upstream.once('error',()=>{
    if(res.headersSent)return res.destroy();
    res.writeHead(503,{'Content-Type':'application/json'});
    res.end(JSON.stringify({error:'Mac unavailable. Start Pair Recorder in Server Hub and try again.'}));
  });
  res.once('close',()=>upstream.destroy());req.pipe(upstream);
});
s.on('error',e=>{if(e.code!=='EADDRINUSE')throw e;process.exit(1)});
s.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));



