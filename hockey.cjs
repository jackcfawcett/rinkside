const team=t=>({NJD:'NJ',LAK:'LA',TBL:'TB',SJS:'SJ'}[t]||t);
const dayCode=date=>date.slice(2,4)+'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[Number(date.slice(5,7))-1]+date.slice(8);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
function realGames(html){
 const all=[];
 for(const [,data] of html.matchAll(/<script[^>]*ld\+json[^>]*>([^<]*)/gi)){
   for(const l of [JSON.parse(data)].flat())for(const {item} of l.itemListElement||[]){
     if(item?.['@type']==='SportsEvent'&&/^https:\/\/www\.realapp\.com\/[\w-]+$/.test(item.url))all.push(item);
   }
 }
 return all;
}
function pair(g,reals,events){
 const {awayTeam:a,homeTeam:h}=g;
 const matches=reals.filter(r=>{
   const [away,home]=r.name.split(' @ ');
   return away&&home&&norm(away).endsWith(norm(a.name.default))&&norm(home).endsWith(norm(h.name.default))&&Math.abs(Date.parse(r.startDate)-Date.parse(g.startTimeUTC))<3600000;
 });
 const tickers=new Set(events.map(e=>e.event_ticker));
 const symbol=[...new Set([team(a.abbrev),a.abbrev])].flatMap(x=>[...new Set([team(h.abbrev),h.abbrev])].map(y=>'KXNHLGOAL-'+dayCode(g.gameDate)+x+y)).find(k=>tickers.has(k));
 return {key:String(g.id),label:a.abbrev+' @ '+h.abbrev,teams:[a.abbrev,h.abbrev],state:g.gameState,start:g.startTimeUTC,
  shootout:g.periodDescriptor?.periodType==='SO',intermission:!!g.clock?.inIntermission,
  remaining:(3-(g.period||1))*1200+(g.clock?.secondsRemaining??1200),
  urls:[matches.length===1?matches[0].url:null,symbol?'https://kalshi.com/markets/kxnhlgoal/nhl-goalscorer/'+symbol.toLowerCase():null]};
}
async function get(url,json=true){
 const r=await fetch(url,{signal:AbortSignal.timeout(13500)});
 if(!r.ok)throw Error(new URL(url).hostname+' returned '+r.status);
 return json?r.json():r.text();
}
const isLive=s=>s==='LIVE'||s==='CRIT';
const final=s=>['OFF','FINAL','OVER'].includes(s);
const cache=new Map();
async function slate(){
 const today=await get('https://api-web.nhle.com/v1/score/now');
 const dates=[today];
 if(new Date().getUTCHours()<9){
   const prev=await get('https://api-web.nhle.com/v1/score/'+today.prevDate);
   if(prev.games.some(g=>isLive(g.gameState)))dates.push(prev);
 }
 const games=[];
 for(const d of dates){
   // Final scores still close existing jobs. Only live games need website matching.
   if(!d.games.some(g=>isLive(g.gameState))){
     for(const g of d.games)if(final(g.gameState))games.push(pair(g,[],[]));
     continue;
   }
   let data=cache.get(d.currentDate);
   if(!data||Date.now()-data.time>120000){
     const [html,kalshi]=await Promise.all([get('https://www.realapp.com/nhl/'+d.currentDate,false),get('https://api.elections.kalshi.com/trade-api/v2/events?series_ticker=KXNHLGOAL&status=open&limit=200')]);
     const reals=realGames(html);
     if(d.games.length&&!reals.length)throw Error('Real schedule unavailable');
     data={time:Date.now(),reals,events:kalshi.events};cache.set(d.currentDate,data);
   }
   for(const g of d.games)if(isLive(g.gameState)||final(g.gameState))games.push(pair(g,data.reals,data.events));
 }
 return games;
}
module.exports={slate,pair,realGames,isLive,final};
