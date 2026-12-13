'use strict';
const {realGames}=require('./hockey.cjs');
const root='https://site.api.espn.com/apis/site/v2/sports/football/nfl/';
const east=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(ms);
const dayCode=d=>d.slice(2,4)+'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[Number(d.slice(5,7))-1]+d.slice(8);
const alias=t=>({WSH:'WAS',JAX:'JAC',LA:'LAR'}[t]||t);
const norm=s=>s.normalize('NFD').replace(/[^a-z0-9]/gi,'').toLowerCase();
function record(teams){
 let w=0,l=0,t=0;
 for(const team of teams){
  const r=team.records?.find(r=>r.type==='total'||r.name==='overall')?.summary||team.record;
  const m=/^(\d+)-(\d+)(?:-(\d+))?$/.exec(r);
  if(!m)return {pct:-1,record:'Record unavailable'};
  w+=+m[1];l+=+m[2];t+=Number(m[3]||0);
 }
 return {pct:(w+t/2)/Math.max(1,w+t+l),record:w+'–'+l+(t?'–'+t:'')};
}
function field(s={},teams){
 const offense=teams.find(t=>s.possession!=null&&String(t.id??t.team.id)===String(s.possession));
 const end=s.lastPlay?.end;
 const pos=offense?.team.abbreviation;
 const spot=(s.possessionText||s.downDistanceText||'').toUpperCase().match(/\b([A-Z]{2,4})\s+(\d{1,2})\s*$/);
 let yards=null;
 if(pos&&spot&&+spot[2]<=50&&teams.some(t=>alias(t.team.abbreviation)===alias(spot[1]))){
  yards=alias(spot[1])===alias(pos)?100-Number(spot[2]):Number(spot[2]);
 }else if(pos&&String(end?.team?.id)===String(s.possession)&&Number.isFinite(end.yardsToEndzone)){
  yards=end.yardsToEndzone;
 }else if(Number.isFinite(s.yardsToEndzone))yards=s.yardsToEndzone;
 const red=yards===null?s.isRedZone===true:yards>0&&yards<=20;
 return {pos,yards,tier:red?2:yards!==null&&yards>0&&yards<50?1:0};
}
function pair(event,reals,markets){
 const c=event.competitions[0],teams=['away','home'].map(side=>c.competitors.find(a=>a.homeAway===side));
 const codes=teams.map(t=>t.team.abbreviation);
 const start=Date.parse(event.date),date=east(start);
 const real=reals.filter(r=>Math.abs(Date.parse(r.startDate)-start)<3600000&&
  r.name.split(' @ ').length===2&&r.name.split(' @ ').every((name,i)=>norm(name).endsWith(norm(teams[i].team.name))));
 const ticker=markets.find(m=>[codes[0],alias(codes[0])].some(a=>[codes[1],alias(codes[1])].some(b=>m.event_ticker==='KXNFLTD-'+dayCode(date)+a+b)))?.event_ticker;
 const st=event.status||c.status;
 const intermission=/HALFTIME|DELAY|SUSPEND/i.test(st.type.name);
 const zone=field(c.situation,teams),combined=record(teams);
 const tag=intermission?st.type.description:zone.tier===2?'Red zone':zone.tier===1?'Past midfield':'Combined '+combined.record;
 const info=[zone.pos,tag,zone.tier&&zone.yards>0?zone.yards+' yd':''].filter(Boolean).join(' · ');
 return {key:String(event.id),sport:'NFL',teams:codes,label:codes.join(' @ '),start:event.date,
   state:st.type.state==='in'?'LIVE':st.type.state==='post'?'FINAL':'PRE',intermission,...zone,...combined,info,
   scores:teams.map(t=>Number(t.score)),period:st.period,clock:st.displayClock,
   urls:[real.length===1?real[0].url:null,ticker?'https://kalshi.com/markets/kxnfltd/nfl-touchdowns/'+ticker.toLowerCase():null]};
}
const cache=new Map();
async function load(url,ttl=0,html=false){
 const item=cache.get(url);
 if(item&&item.until>Date.now())return item.data;
 const r=await fetch(url,{signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw Error('NFL feed unavailable');
 const data=html?await r.text():await r.json();
 if(ttl)cache.set(url,{data,until:Date.now()+ttl});
 return data;
}
async function slate(){
 const board=await load(root+'scoreboard');
 const live=board.events.filter(e=>e.status.type.state==='in');
 const dates=[...new Set(live.map(e=>east(Date.parse(e.date))))];
 const games=board.events.filter(e=>e.status.type.state==='post').map(e=>({key:String(e.id),sport:'NFL',state:'FINAL'}));
 if(!dates.length)return games;
 const [markets,...pages]=await Promise.all([
  load('https://api.elections.kalshi.com/trade-api/v2/events?series_ticker=KXNFLTD&status=open&limit=200',90000),
  ...dates.map(d=>load('https://www.realapp.com/nfl/'+d,300000,true))
 ]);
 const reals=pages.flatMap(realGames);
 if(!reals.length)throw Error('Real NFL games unavailable');
 return games.concat(live.map(e=>pair(e,reals,markets.events)));
}
// Protect a clip in progress. Otherwise prefer NFL drives, with NHL filling spare slots.
function choose(games,jobs,retry,limit,now=Date.now()){
 const live=games.filter(g=>g.state==='LIVE'||g.state==='CRIT');
 const available=g=>jobs.has(g.key)||g.urls.every(Boolean)&&!(now<retry.get(g.key));
 const safe=g=>jobs.get(g.key)?.keepUntil>now;
 const compare=(a,b)=>{
  const rank=Number(safe(b))-Number(safe(a))||Number(available(b))-Number(available(a))||
   Number(b.sport==='NFL'&&!b.intermission)-Number(a.sport==='NFL'&&!a.intermission)||
   Number(a.sport==='NFL'&&a.intermission)-Number(b.sport==='NFL'&&b.intermission);
  if(rank)return rank;
  if(a.sport==='NFL'){
    const tier=b.tier-a.tier||(a.tier?(a.yards??20)-(b.yards??20):0);
    if(tier)return tier;
    if(b.pct!==a.pct)return b.pct-a.pct;
  }
  return Number(jobs.has(b.key))-Number(jobs.has(a.key))||Number(a.intermission)-Number(b.intermission)||
   (a.remaining||0)-(b.remaining||0)||a.key.localeCompare(b.key);
 };
 return live.sort(compare).slice(0,limit);
}
function change(prev,score,side,nfl){
 if(score[1-side]!==prev[1-side])return null;
 const diff=score[side]-prev[side];
 if(nfl?![6,7,8].includes(diff):diff!==1)return null;
 const raw=score.slice();
 if(nfl)raw[side]=prev[side]+6;
 return raw.join('–');
}
function touchdowns(summary,teams,previous,now,observing){
 const plays=[...(summary.drives?.previous||[]),summary.drives?.current].flatMap(d=>d?.plays||[]);
 const rows=[];let totals=[0,0];
 for(const p of summary.scoringPlays||[]){
  const side=teams.indexOf(p.team?.abbreviation);
  const score=[p.awayScore,p.homeScore],prior=totals;totals=score;
  if(side<0||!(p.scoringType?.abbreviation==='TD'||/\btouchdown\b/i.test(p.type?.text||'')))continue;
  const td=change(prior,score,side,true)||score.join('–');
  const old=previous.find(g=>g.id===p.id||g.score===td&&g.team===teams[side]);
  const clock=Date.parse(plays.find(a=>a.id===p.id)?.wallclock||p.wallclock);
  const detected=old?old.detected:observing?now:null;
  const scorer=(p.text||'').split(/\s+\d+\s+(?:Yd|Yard)|\s+for\s+|\s+\(/i)[0].trim();
  rows.push({id:p.id,team:teams[side],period:p.period.number,gameClock:p.clock.displayValue,score:td,
   scorer:scorer||'Touchdown',detected,time:clock||old?.time||detected,source:clock?'play':'observed'});
 }
 return rows;
}
async function refresh(m,job){
 const s=await load(root+'summary?event='+m.key);
 const c=s.header.competitions[0],now=Date.now(),teams=m.label.split(' @ ');
 const goals=touchdowns(s,teams,m.goals,now,!!m.checked&&now-m.checked<65000);
 const totals=['away','home'].map(side=>c.competitors.find(t=>t.homeAway===side)?.score);
 m.result=totals.join('–');m.goals=goals;m.checked=now;m.puck=m.start;
 m.final=c.status.type.state==='post';m.finished=m.final?(m.finished||now):null;
 m.periodType=c.status.period>4?'OT':'REG';
 if(job?.started&&job.fallback)for(const g of goals){
   if(g.detected!==now||job.hits?.some(h=>h.score===g.score)||m.files.some(f=>f.hits?.some(h=>h.score===g.score)))continue;
   if(g.time<job.started-30000)continue;
   job.fallback({...g,time:now});
 }
}
module.exports={pair,slate,field,choose,change,touchdowns,refresh};

