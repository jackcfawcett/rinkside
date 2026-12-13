'use strict';
// Read the public Goalscorer panel only. No account, order form or trading endpoint.
const norm = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z]/g,'');
const market = /^https:\/\/kalshi\.com\/markets\/kxnhlgoal\/nhl-goalscorer\/kxnhlgoal-\d\d[a-z]{3}\d\d[a-z]{4,8}$/;
const ttl = 30000;

function recentHit(job,now) {
  const hit=job?.hits?.at(-1);
  if(!hit || job.stop || job.shootout || (job.sport||'NHL')!=='NHL' ||
     hit.time<job.started || hit.time>now || now-hit.time>=ttl ||
     job.score?.join('–')!==hit.score || !market.test(job.urls?.[1]))return null;
  return hit;
}

// A Real score change must be the exact goal credited by the NHL, including team.
function confirm(job,game,now) {
  const hit=recentHit(job,now);
  if(!hit || String(game.id)!==job.key || !['LIVE','CRIT'].includes(game.gameState) ||
     game.periodDescriptor?.periodType==='SO' || game.awayTeam.abbrev!==job.teams[0] ||
     game.homeTeam.abbrev!==job.teams[1] ||
     game.awayTeam.score+'–'+game.homeTeam.score!==hit.score)return null;
  const goals=(game.goals||[]).filter(g=>g.periodDescriptor?.periodType!=='SO');
  const g=goals.at(-1);
  if(!g?.playerId || g.teamAbbrev!==hit.team || g.awayScore+'–'+g.homeScore!==hit.score ||
     goals.length!==g.awayScore+g.homeScore || goals.some(p=>!p.playerId) ||
     goals.filter(p=>p.playerId===g.playerId).length!==1 ||
     !g.firstName?.default || !g.lastName?.default)return null;
  return {
    hit,
    playerId:g.playerId,
    player:g.firstName.default+' '+g.lastName.default,
    firstNamedAt:now,
    confirmed:now,
    scorerChanged:false
  };
}

// Executed inside the existing isolated, signed-out market tab.
function visibleRows() {
  const panels=[...document.querySelectorAll('[data-goals]')];
  if(panels.length!==1 || panels[0].querySelector('h2')?.textContent.trim()!=='Goalscorer')return [];
  const clean=s=>s.replace(/\s+/g,' ').trim();
  return [...panels[0].querySelectorAll('.list-item-hover')].flatMap(row=>{
    const text=clean(row.innerText);
    const name=text.match(/^([^:]+):\s*1\s*\+(?!\d)/)?.[1];
    if(!name || !row.getClientRects().length)return [];
    const yes=[...row.querySelectorAll('button')].filter(b=>/^Yes/i.test(clean(b.innerText)) &&
      b.getClientRects().length && getComputedStyle(b).visibility==='visible');
    const b=yes[0];
    const price=yes.length===1 && !b.matches(':disabled,[aria-disabled="true"]') &&
      clean(b.innerText).match(/^Yes\s*(\d{1,2}(?:\.\d{1,2})?)\s*¢$/i);
    return [{name,cents:price?Number(price[1]):null}];
  });
}
function match(rows,player) {
  const found=rows.filter(row=>norm(row.name)===norm(player));
  const cents=found[0]?.cents;
  return found.length===1 && Number.isFinite(cents) && cents>0 && cents<50 ? cents : null;
}
// Do not let a busy market page hold up either the stream or the clip writer.
function sample(job,page,now,clock=Date.now) {
  const c=job.confirmedGoal;
  if(!c || recentHit(job,now)!==c.hit || now-c.confirmed>16000 || job.readingPrice)return;
  job.readingPrice=true;
  const readStarted=clock();
  page.evaluate(visibleRows).then(rows=>{
    if(job.confirmedGoal!==c)return;
    const readFinished=clock();
    const cents=match(rows,c.player);
    job.goalQuote=cents===null?null:{
      c,cents,read:now,readStarted,readFinished,readMs:Math.max(0,readFinished-readStarted)
    };
    if(cents!==null)job.onQuote?.(job.goalQuote);
  }).catch(()=>{job.goalQuote=null}).finally(()=>{job.readingPrice=false});
}
function review(job,now) {
  const q=job?.goalQuote;
  if(!q || job.state!=='recording' || q.c!==job.confirmedGoal || recentHit(job,now)!==q.c.hit ||
     now-q.read>=3500 || now-job.last>=3500 || now-q.c.confirmed>16000)return null;
  return {player:q.c.player,score:q.c.hit.score,team:q.c.hit.team,cents:q.cents,
    url:job.urls[1],read:q.read,expires:Math.min(q.c.hit.time+ttl,q.read+3500,q.c.confirmed+16000)};
}
module.exports={recentHit,confirm,visibleRows,match,sample,review};
