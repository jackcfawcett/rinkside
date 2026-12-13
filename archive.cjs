'use strict';
const fs=require('node:fs'),path=require('node:path');
const goalReview=require('./goal-review.cjs');
const index=new Map();
// Read only the headers of completed fMP4 fragments. An unfinished mdat is retried.
function inspect(file,name){
 const stat=fs.statSync(file);
 let r=index.get(name);
 if(!r||r.pos>stat.size){
  r={pos:0,offsets:[],duration:0,scale:0};
  index.set(name,r);
 }
 if(r.done||r.size===stat.size)return r;
 const fd=fs.openSync(file,'r');
 const header=Buffer.alloc(8);
 const read=(pos,size)=>{const b=Buffer.alloc(size);if(fs.readSync(fd,b,0,size,pos)!==size)throw Error('Short video read');return b};
 try{
  while(r.pos+8<=stat.size){
    if(fs.readSync(fd,header,0,8,r.pos)!==8)break;
    const size=header.readUInt32BE(),type=header.toString('ascii',4,8);
    if(size<8||r.pos+size>stat.size)break;
    if(type==='moov'&&size<1048576){
      const b=read(r.pos,size),m=b.indexOf('mdhd'),a=b.indexOf('avcC');
      if(m<0||a<0)throw Error('Unexpected MP4 format');
      r.scale=b.readUInt32BE(m+(b[m+4]?24:16));
      r.codec='avc1.'+b.toString('hex',a+5,a+8);
    }
    if(type==='moof'&&size<65536){
      const b=read(r.pos,size),f=b.indexOf('tfhd'),d=b.indexOf('tfdt'),t=b.indexOf('trun');
      if(f<0||d<0||t<0||!r.scale)throw Error('Missing MP4 timing');
      const start=b[d+4]?Number(b.readBigUInt64BE(d+8)):b.readUInt32BE(d+8);
      const count=b.readUInt32BE(t+8),duration=b.readUInt32BE(f+12);
      r.pending={offset:r.pos,start:start*1000/r.scale,end:(start+count*duration)*1000/r.scale};
    }
    if(type==='mdat'&&r.pending){
      const p=r.pending;
      if(!r.offsets.length)r.offsets.push(p.offset);
      if(r.offsets.at(-1)!==p.offset||p.end<=p.start)throw Error('Non-contiguous fragments');
      r.offsets.push(r.pos+size);r.duration=p.end;
      r.pending=null;
    }
    r.pos+=size;
    if(type==='mfra'){r.done=true;break}
  }
  r.size=stat.size;
  return r;
 }finally{fs.closeSync(fd)}
}
const valid=/^[A-Z]{2,4}-[A-Z]{2,4}_\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z_[a-f0-9]{8}\.mp4$/;
const fileTime=name=>Date.parse(name.split('_')[1].replace(/T(\d+)-(\d+)-(\d+)-(\d+)Z/,'T$1:$2:$3.$4Z'));
const gameDate=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(ms);
const ESPN='https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/';
const abbr=t=>({NJD:'NJ',TBL:'TB',LAK:'LA',SJS:'SJ'}[t]||t);
const cache=new Map();
async function api(url,ttl=10000,fresh=false){
 let item=cache.get(url);
 if(fresh||!item||Date.now()>item.until){
  const req=fetch(url,{signal:AbortSignal.timeout(9000)}).then(r=>{if(!r.ok)throw Error('Feed offline');return r.json()});
  item={req,until:Date.now()+ttl};cache.set(url,item);
  for(const [key,v] of cache)if(v.until<Date.now())cache.delete(key);
 }
 return item.req;
}
function official(rows){
 return rows.filter(g=>g.periodDescriptor?.periodType!=='SO').map(g=>({
   period:g.period,gameClock:g.timeInPeriod,team:g.teamAbbrev,scorer:g.name?.default||g.lastName?.default||'Goal',
   score:g.awayScore+'–'+g.homeScore
 }));
}
function merge(rows,plays,previous,now,start,observing){
 const out=[];
 for(const g of rows){
   const before=previous.find(p=>p.period===g.period&&p.team===g.team&&p.score===g.score);
   const found=plays.find(p=>p.scoringPlay&&p.period?.number===g.period&&p.awayScore+'–'+p.homeScore===g.score);
   const clock=Date.parse(found?.wallclock);
   const at=Number.isFinite(clock)&&clock>=start-600000&&clock<=now+30000?clock:null;
   const detected=before?before.detected:(observing?now:null);
   out.push({...g,time:at||before?.time||detected,detected,source:at?'play':before?.source||'observed'});
 }
 return out;
}
function create(dir,jobs){
 const meta=path.join(path.dirname(dir),'timeline');fs.mkdirSync(meta,{recursive:true,mode:0o700});
 // Optional verified start times and score changes from pre-index recordings.
 let imported={};
 try{imported=JSON.parse(fs.readFileSync(path.join(path.dirname(dir),'import.json'),'utf8'))}catch{}
 function verified(file){
  const entry=imported[file];
  return Number.isFinite(entry?.start)&&Array.isArray(entry.hits)?{file,start:entry.start,hits:entry.hits}:null;
 }
 const matches=new Map(),owners=new Map(),busy=new Map(),espnBusy=new Map(),pendingFresh=new Set();
 function remember(m){
  matches.set(m.key,m);for(const f of m.files)owners.set(f.file,m);
 }
 for(const name of fs.readdirSync(meta).filter(f=>/^\d+\.json$/.test(f))){
   try{
    const m=JSON.parse(fs.readFileSync(path.join(meta,name),'utf8'));
    const files=m.files.map(item=>verified(item.file)||item);
    if(JSON.stringify(files)!==JSON.stringify(m.files))save({...m,files});
    else remember(m);
   }catch{}
 }
 function save(m){
  const file=path.join(meta,m.key+'.json');
  fs.writeFileSync(file+'.tmp',JSON.stringify(m),{mode:0o600});fs.renameSync(file+'.tmp',file);
  remember(m);
 }
 function match(key,label,date,start){
  return matches.get(key)||{key,label,date,start,goals:[],files:[]};
 }
 function track(j){
   const m=match(j.key,j.label,gameDate(Date.parse(j.start)),Date.parse(j.start));
   m.sport=j.sport||'NHL';
  if(!matches.has(j.key))save(m);
   j.onClip=item=>{m.files.push(item);save(m)};
   if(m.sport==='NHL')j.checkScorer=()=>poll(m,true);
   poll(m);
 }
 function register(j){
  if(!j.started||!valid.test(j.file))return;
  const owner=owners.get(j.file);
  if(owner){
   const info=owner.files.find(f=>f.file===j.file);
   if(j.hits&&JSON.stringify(info.hits)!==JSON.stringify(j.hits)){
     info.hits=j.hits.slice();save(owner);
   }
   return;
  }
  const m=match(j.key,j.label,gameDate(Date.parse(j.start)),Date.parse(j.start));
  m.files.push({file:j.file,start:j.started});save(m);
 }
 async function migrate(){
  for(const file of fs.readdirSync(dir).filter(f=>valid.test(f)&&!owners.has(f))){
   try{
    const at=fileTime(file),label=file.split('_')[0].replace('-',' @ '),date=gameDate(at);
    const board=await api('https://api-web.nhle.com/v1/score/'+date);
    const g=board.games.find(g=>g.awayTeam.abbrev+' @ '+g.homeTeam.abbrev===label);
    if(!g||owners.has(file))continue;
    const m=match(String(g.id),label,date,Date.parse(g.startTimeUTC));
    const p=path.join(dir,file),i=inspect(p,file);
    const estimated=fs.statSync(p).mtimeMs-i.duration;
    m.files.push(verified(file)||{file,start:Math.round(estimated>=at&&estimated<at+180000?estimated:at),estimated:true});
    save(m);
   }catch{}
  }
  for(const m of matches.values())if(!m.checked)poll(m);
 }
 function refreshEspn(m,observing){
   if(espnBusy.has(m.key))return;
   const task=(async()=>{
    try{
     if(!m.espn){
       const scores=await api(ESPN+'scoreboard?dates='+m.date.replaceAll('-',''),600000);
       const pair=m.label.split(' @ ').map(abbr).join(' @ ');
       const event=scores.events.find(e=>e.shortName===pair&&Math.abs(Date.parse(e.date)-m.start)<3600000);
       if(event)m.espn=event.id;
     }
     if(m.espn){
       const summary=await api(ESPN+'summary?event='+m.espn);
       const plays=summary.plays||[];
       const stamp=Date.parse(plays.find(p=>p.period?.number===1&&p.wallclock)?.wallclock);
       if(stamp>=m.start-600000&&stamp<=m.start+7200000)m.puck=stamp;
       const latestRows=m.goals.map(({period,gameClock,team,scorer,score})=>({period,gameClock,team,scorer,score}));
       m.goals=merge(latestRows,plays,m.goals,Date.now(),m.start,observing);m.espnChecked=Date.now();
       save(m);
     }
    }catch{}
   })().finally(()=>espnBusy.delete(m.key));
   espnBusy.set(m.key,task);
 }
 async function refresh(m,fresh=false){
   if(m.sport==='NFL'){await require('./football.cjs').refresh(m,jobs.get(m.key));save(m);return}
   const nhl=await api('https://api-web.nhle.com/v1/score/'+m.date,1800,fresh);
   // Stamp confirmation after the feed response arrives rather than before fetch.
   const now=Date.now();
   const game=nhl.games.find(x=>String(x.id)===m.key);
   if(!game)return;
   const rows=official(game.goals||[]);
   const final=['FINAL','OFF','OVER'].includes(game.gameState);
   m.result=Number.isInteger(game.awayTeam.score)&&Number.isInteger(game.homeTeam.score)?
    game.awayTeam.score+'–'+game.homeTeam.score:null;
   m.periodType=game.periodDescriptor?.periodType;
   const observing=!!m.checked&&now-m.checked<65000;
   const old=m.goals;
   m.goals=merge(rows,[],old,now,m.start,observing);
   m.checked=now;m.final=final;
   const live=jobs.get(m.key);
   if(live){
     const c=goalReview.confirm(live,game,now);
     if(c && live.confirmedGoal?.hit===c.hit && live.confirmedGoal.playerId===c.playerId){
       live.confirmedGoal.confirmed=now;
     }else if(c && live.confirmedGoal?.hit===c.hit && live.confirmedGoal.playerId!==c.playerId){
       live.confirmedGoal={...c,firstNamedAt:live.confirmedGoal.firstNamedAt,scorerChanged:true,
         previousPlayerId:live.confirmedGoal.playerId};
     }else{
       live.confirmedGoal=c;
     }
     if(live.confirmedGoal)live.onConfirmed?.(live.confirmedGoal);
   }
   if(live?.started&&live.fallback){
    for(const goal of m.goals){
     if(goal.detected!==now||now<=live.started)continue;
     if(live.hits?.some(h=>h.score===goal.score)||m.files.some(f=>f.hits?.some(h=>h.score===goal.score)))continue;
     if(live.score&&live.score.join('–')===goal.score)continue;
     live.fallback({...goal,time:now});
    }
   }
   if(final&&!m.finished)m.finished=now;
   if(!final)m.finished=null;
   save(m);
   // Keep ESPN enrichment off the NHL confirmation lock so slow summary fetches never stall goal checks.
   if(!m.puck||m.goals.some(g=>g.source!=='play')||!m.espnChecked||now-m.espnChecked>120000){
     refreshEspn(m,observing);
   }
 }
 function poll(m,fresh=false){
   if(busy.has(m.key)){
     if(fresh)pendingFresh.add(m.key);
     return busy.get(m.key);
   }
   const run=refresh(m,fresh).catch(()=>{}).finally(()=>{
     busy.delete(m.key);
     if(pendingFresh.delete(m.key))poll(m,true);
   });
   busy.set(m.key,run);
   return run;
 }
 function check(){
   for(const j of jobs.values())register(j);
   for(const m of matches.values()){
    const active=jobs.has(m.key);
    const recent=goalReview.recentHit(jobs.get(m.key),Date.now());
    const interval=recent?3500:m.sport==='NFL'&&!active?90000:10500;
    if((active||!m.finished||Date.now()-m.finished<300000)&&Date.now()-(m.checked||0)>interval)poll(m);
   }
 }
 function filePath(name){
   if(!valid.test(name))return null;
   const file=path.join(dir,name);
   if(fs.existsSync(file))return file;
   if([...jobs.values()].some(j=>j.file===name)&&fs.existsSync(file+'.partial'))return file+'.partial';
   return null;
 }
 function timeline(key){
   for(const j of jobs.values())register(j);
   const m=matches.get(key)||owners.get(key);
   if(!m)return null;
   if(!m.checked||m.goals.some(g=>!g.time)&&Date.now()-m.checked>60000)poll(m);
   const job=jobs.get(m.key);
   const segments=[];
   for(const item of m.files){
     const file=filePath(item.file);if(!file)continue;
     const i=inspect(file,item.file);
     if(i.duration)segments.push({...item,end:item.start+i.duration,offsets:i.offsets,codec:i.codec});
   }
   segments.sort((a,b)=>a.start-b.start);
   const active=job?.state==='recording';
   const last=active?job.last:segments.length?Math.max(...segments.map(s=>s.end)):null;
   const hits=m.files.flatMap(f=>f.hits||[]).concat(job?.hits||[]);
   const goals=m.goals.map(g=>{
    const hit=hits.findLast(h=>h.score===g.score&&h.team===g.team&&(!g.time||Math.abs(g.time-h.time)<180000));
    return hit?{...g,time:hit.time,source:hit.fallback?'observed':'screen'}:g;
   });
   for(const hit of hits)if(!m.final&&Date.now()-hit.time<120000&&!goals.some(g=>g.score===hit.score)){
     goals.push({...hit,source:'screen',scorer:'Score change',pending:true});
   }
   return {key:m.key,sport:m.sport||'NHL',label:m.label,segments,goals,checked:m.checked,puck:m.puck,
     active,started:job?.started,last,now:Date.now(),final:m.final};
 }
 function library(){
  const list=[];
  for(const m of matches.values()){
   if(!m.files.length)continue;
   try{
    const t=timeline(m.key);
    const files=t.segments.filter(p=>fs.existsSync(path.join(dir,p.file))).map(p=>({
      name:p.file,start:p.start,end:p.end,clip:p.clip,score:p.hits?.[0]?.score,bytes:fs.statSync(path.join(dir,p.file)).size
    }));
    if(!files.length)continue;
    list.push({key:m.key,sport:m.sport||'NHL',label:m.label,date:m.date,start:m.puck||m.start,files,final:m.final,result:m.result,periodType:m.periodType,
      goals:t.goals.map(g=>({...g,available:files.some(p=>p.start<=g.time&&p.end>g.time)}))});
   }catch{}
  }
  return list.sort((a,b)=>b.start-a.start);
 }
 setInterval(()=>{try{check()}catch{}},2000).unref();
 setInterval(()=>migrate().catch(()=>{}),120000).unref();
 migrate().catch(()=>{});
 return {timeline,track,register,filePath,migrate,owners,library};
}
module.exports={create,inspect,official,merge};
