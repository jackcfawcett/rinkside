// The entire pair is one timestamped frame, including the market panel.
(() => {
 const css=document.createElement('style');
 css.textContent=`
#replayPlayer{position:fixed;inset:0;border:0;padding:0;margin:0;color:#eff6ff;background:#05090f;width:100%;height:100%;max-width:none;max-height:none;font:14px/1.3 "Segoe UI",system-ui,sans-serif;overflow:hidden}
#replayPlayer[open]{display:flex;flex-direction:column}
#replayPlayer::backdrop{background:#05090f}
#replayPlayer .rp-bar{display:flex;align-items:center;gap:14px;padding:9px 18px;background:#101b2b;flex:none}
#replayPlayer .rp-bar:first-child{border-bottom:1px solid #26394b}
#replayPlayer .rp-match{font-size:18px;letter-spacing:.1px;font-weight:700}
#replayPlayer .rp-flag{font:700 12px "Segoe UI",sans-serif;letter-spacing:.7px;color:#ffc572}
#replayPlayer .rp-flag.on{color:#6de7c3}
#replayPlayer .rp-flag:before{content:"";display:inline-block;border-radius:50%;width:7px;height:7px;margin-right:6px;background:currentColor;vertical-align:1px}
#replayPlayer .rp-time{font:500 13px "Segoe UI",sans-serif;color:#bbcbdd;font-variant-numeric:tabular-nums;margin-left:auto}
#replayPlayer button{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;font:600 14px "Segoe UI",sans-serif;color:#e7f1ff;min-height:34px;padding:6px 12px;white-space:nowrap;border:1px solid #374b60;border-radius:7px;background:#19293b}
#replayPlayer button:hover{background:#2b435e}
#replayPlayer .rp-action{width:84px;justify-content:center}
#replayPlayer button.rp-live{color:#102b28;background:#74e4bf;border-color:#74e4bf;min-width:81px}
#replayPlayer button:disabled{cursor:default;opacity:.56}
#replayPlayer .rp-view{flex:1;min-height:0;display:grid;place-items:center;position:relative}
#replayPlayer canvas,#replayPlayer video{display:block;position:absolute;inset:0;width:100%;height:100%;max-height:none;object-fit:contain;cursor:pointer;background:#03070b}
#replayPlayer .rp-note{padding:8px 16px;color:#fff;position:relative;background:#142231ee;border-radius:7px;pointer-events:none}
#replayPlayer .rp-note:empty{display:none}
#replayPlayer .rp-controls{border-top:1px solid #2d4056;background:#101b29;padding:10px 18px 13px}
#replayPlayer .rp-track{display:flex;gap:14px;align-items:center}
#replayPlayer .rp-range{flex:1;width:0;min-width:60px;appearance:none;height:24px;cursor:pointer;margin:0;background:transparent;accent-color:#72e5c1}
#replayPlayer .rp-range::-webkit-slider-runnable-track{height:5px;border-radius:6px;background:transparent}
#replayPlayer .rp-range::-webkit-slider-thumb{appearance:none;border-radius:50%;background:#e3fff7;width:15px;height:15px;box-shadow:0 0 0 2px #15775f;margin-top:-5px}
#replayPlayer .rp-offset,#replayPlayer .rp-span{font:600 13px "Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color:#b3c3d6;min-width:40px}
#replayPlayer .rp-offset{text-align:right;color:#70e1bd}
#replayPlayer .rp-actions{display:flex;align-items:center;gap:9px;margin-top:8px}
#replayPlayer .rp-hint{margin-left:auto;color:#acbdd3;font-size:13px}
@media(max-width:760px){#replayPlayer .rp-hint{display:none}#replayPlayer .rp-live{margin-left:auto}#replayPlayer .rp-time{font-size:11px}#replayPlayer .rp-bar{gap:9px;padding:7px 10px}#replayPlayer .rp-match{font-size:15px}#replayPlayer button{font-size:12px;padding:6px 8px}#replayPlayer .rp-controls{padding:6px 9px}#replayPlayer .rp-actions{gap:5px}}
@media(max-width:490px){#replayPlayer .rp-time{display:none}#replayPlayer .rp-bar button{margin-left:auto}#replayPlayer .rp-live{min-width:0!important}#replayPlayer .rp-action{width:64px}#replayPlayer .rp-match{font-size:13px}#replayPlayer .rp-actions{justify-content:space-between}}
`;
 document.head.append(css);
 const dialog=document.createElement('dialog');dialog.id='replayPlayer';dialog.setAttribute('aria-label','Game replay');
 dialog.innerHTML=`
 <div class="rp-bar">
   <button class="rp-back" title="Return to games (Esc)">‹ Back</button>
   <b class="rp-match"></b><span class="rp-flag"></span><span class="rp-time"></span>
 </div>
 <div class="rp-view"><video muted playsinline preload="auto" hidden></video><canvas width="1728" height="1152" aria-label="Real Sports and Kalshi" title="Click to play or pause"></canvas><div class="rp-note"></div></div>
 <div class="rp-controls">
   <div class="rp-summary"><b>Game timeline</b><span class="rp-legend"></span><button class="rp-goals" aria-expanded="false">Goals</button></div><div class="rp-list" hidden></div><div class="rp-track"><span class="rp-span"></span><div class="rp-rail"><div class="rp-bed"></div><div class="rp-marks"></div><input type="range" class="rp-range" min="0" max="1" step="100" value="0" aria-label="Replay timeline"></div><span class="rp-offset"></span></div>
   <div class="rp-actions">
    <button class="rp-action"></button>
    <button class="rp-start" title="Rewind to the oldest available frame (Home)">Start</button>
    <button class="rp-prev" title="Rewind 10 seconds (Left arrow)">−10 s</button>
    <button class="rp-next" title="Forward 10 seconds (Right arrow)">+10 s</button>
    <span class="rp-hint"></span>
    <button class="rp-live" title="Jump to live (End)">Go live</button>
   </div>
 </div>`;
 document.body.append(dialog);
 const q=name=>dialog.querySelector('.rp-'+name),canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 const slider=q('range');

 css.textContent+=
 '#replayPlayer [hidden]{display:none!important}#replayPlayer .rp-controls{position:relative;padding-top:6px}'+
 '#replayPlayer .rp-summary{display:flex;align-items:center;gap:12px;font-size:13px}#replayPlayer .rp-legend{color:#adc2d8;font-size:12px;margin-right:auto}'+
 '#replayPlayer .rp-goals{padding:4px 10px;min-height:27px;color:#ffd481;font-size:13px;border-color:#756042;background:#352e24}'+
 '#replayPlayer .rp-rail{height:29px;position:relative;flex:1;min-width:20px;margin:5px 0 0}'+
 '#replayPlayer .rp-range{width:100%;position:absolute;inset:0;height:100%;min-width:0;z-index:1;padding:0;border:0}'+
 '#replayPlayer .rp-bed{position:absolute;top:12px;left:7px;right:7px;background:repeating-linear-gradient(-45deg,#586577 0 3px,#283746 3px 6px);height:6px;border-radius:5px}'+
 '#replayPlayer .rp-bed i{position:absolute;height:100%;background:#526c8c;border-radius:3px}#replayPlayer .rp-bed i:after{content:"";position:absolute;inset:0;background:#72e5c1;border-radius:3px;clip-path:inset(0 var(--unplayed) 0 0)}'+
 '#replayPlayer .rp-marks{position:absolute;left:7px;right:7px;top:-9px;height:18px}'+
 '#replayPlayer .rp-marker{position:absolute;z-index:2;width:18px;height:21px;min-height:0;border:0;padding:0;background:none;transform:translateX(-50%)}'+
 '#replayPlayer .rp-marker:before{content:"";position:absolute;top:2px;width:10px;height:10px;transform:rotate(45deg);background:#ffc362;border:2px solid #101b29;border-radius:3px}'+
 '#replayPlayer .rp-marker.missing:before{width:8px;height:8px;background:#101b29;border:2px solid #d6a862}#replayPlayer .rp-marker:hover:before{background:white}'+
 '#replayPlayer .rp-marker:after{content:"";position:absolute;top:13px;background:#ffc362;height:13px;width:2px;pointer-events:none}'+
 '#replayPlayer .rp-list{position:absolute;bottom:100%;right:14px;width:min(520px,96%);background:#142336;box-shadow:0 5px 28px #0009;border:1px solid #40576e;border-radius:10px;padding:6px;max-height:54vh;overflow:auto;z-index:5}'+
 '#replayPlayer .rp-list button{width:100%;justify-content:space-between;border:0;white-space:normal;text-align:left;font-size:13px;margin:1px 0}#replayPlayer .rp-list span{font-size:12px;color:#ffc97c}'+
 '#replayPlayer .rp-note{z-index:1}#replayPlayer .rp-track{gap:9px}#replayPlayer .rp-offset,#replayPlayer .rp-span{min-width:54px}'+
 '@media(max-width:650px){#replayPlayer .rp-summary b{display:none}#replayPlayer .rp-legend{font-size:10px}#replayPlayer .rp-track{gap:3px}}';
 const video=dialog.querySelector('video');
 const fmt=ms=>{const n=Math.floor(Math.max(0,ms)/1000),pad=n=>String(n).padStart(2,'0');return (n>=3600?Math.floor(n/3600)+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)};
 const clock=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',second:'2-digit'});
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 let session=null;
 function note(msg){q('note').textContent=msg}
 function segment(s,t){return s.parts.findLast(p=>p.start<=t&&p.end>t)}
 function covered(s,t){return t&&(!!segment(s,t)||(s.active&&t>=s.recent&&t<=s.last))}
 function intervals(s){
  if(s.cue)return [[s.first,s.last]];
  const out=s.parts.map(p=>[p.start,p.end]);
  if(s.active&&s.recent&&s.recent<=s.last){
   const last=out.at(-1);
   if(last&&last[1]>=s.recent)last[1]=s.last;
   else out.push([s.recent,s.last]);
  }
  return out;
 }
 function markers(s){
   const sig=JSON.stringify([s.goals,s.goals.map(g=>!!covered(s,g.time))]);
   if(s.sig===sig)return;
   s.sig=sig;q('marks').replaceChildren();q('list').replaceChildren();
   q('goals').textContent='◆ '+s.goals.length+(s.nfl?(s.goals.length===1?' TD':' TDs'):(s.goals.length===1?' goal':' goals'));
   q('goals').disabled=!s.goals.length;
   for(const g of s.goals){
     const ok=covered(s,g.time);
     const period=s.nfl?(g.period>4?'OT':'Q'+g.period):g.period>3?(g.period===4?'OT':(g.period-3)+'OT'):'P'+g.period;
     const title=(g.pending?'Pending':period+' '+g.gameClock)+' · '+g.team+' · '+g.scorer+' · '+g.score;
     const detail=!g.time?'Time unavailable':!ok?'No footage':(g.source==='screen'?'':'≈ ')+clock.format(g.time);
     const select=()=>{
       list(false);
       if(!ok){q('legend').textContent=title+' · '+detail;return}
       const p=segment(s,g.time);
       seek(s,Math.max(p?.start||s.recent,g.time-30000),false);
       q('legend').textContent=title+' · '+detail;
     };
     const row=document.createElement('button');row.textContent=title;
     const d=document.createElement('span');d.textContent=detail;row.append(d);row.onclick=select;q('list').append(row);
     if(!g.time)continue;
     const m=document.createElement('button');m.className='rp-marker'+(ok?'':' missing');
     m.title=title+' · '+detail;m.setAttribute('aria-label',m.title);m.dataset.time=g.time;
     m.onclick=select;
     m.onmouseenter=m.onfocus=()=>q('legend').textContent=m.title;
     m.onmouseleave=()=>legend(s);
     q('marks').append(m);
   }
   legend(s);
 }
 function legend(s){
  if(s.cue){q('legend').textContent=s.goals[0]?.scorer+' · '+s.goals[0]?.team;return}
  const gap=s.first+1500<(s.parts[0]?.start??s.recent)||intervals(s).length>1;
  q('legend').textContent=!s.checked?'Checking scores…':(gap?'Striped areas have no footage. ':'')+(s.goals.length?'Select a marker for up to 30 seconds of lead-in.':'');
 }
 function list(open){q('list').hidden=!open;q('goals').setAttribute('aria-expanded',String(open))}
 function controls(s){
  if(s!==session||!s.last)return;
  const span=Math.max(s.last-s.first,1),pos=s.dragging?s.preview:s.position;
  const pct=t=>Math.min(100,Math.max(0,(t-s.first)*100/span))+'%';
  if(!s.dragging){
   slider.max=String(span);slider.value=String(Math.max(0,pos-s.first));
  }
  slider.setAttribute('aria-valuetext',fmt(pos-s.first)+' of '+fmt(span));
  q('span').textContent=fmt(pos-s.first);
  q('offset').textContent=fmt(span);
  const rows=intervals(s);
  while(q('bed').children.length>rows.length)q('bed').lastChild.remove();
  rows.forEach(([a,b],i)=>{
   const n=q('bed').children[i]||q('bed').appendChild(document.createElement('i'));
   n.style.left=pct(a);n.style.right=(100-parseFloat(pct(b)))+'%';
   n.style.setProperty('--unplayed',Math.max(0,Math.min(100,(b-pos)*100/Math.max(1,b-a)))+'%');
  });
  markers(s);
  for(const m of q('marks').children)m.style.left=pct(+m.dataset.time);
  q('action').textContent=s.paused?'▶ Play':'Ⅱ Pause';
  q('flag').textContent=s.dragging?'SEEK':s.paused?'PAUSED':s.live?(s.delayed?'DELAYED':'LIVE'):'REPLAY';
  q('flag').classList.toggle('on',s.live&&!s.delayed&&!s.paused);
  q('live').hidden=!s.active;q('live').disabled=s.live;
  q('next').disabled=s.live;
  q('time').textContent=clock.format(pos)+(s.active&&!s.live?'  ·  −'+fmt(s.last-pos):'');
  q('hint').textContent=s.active?'Home for start · End for live':'Space to pause · ← → skip 10 s';
 }
 function stopMedia(s){
   s.seq++;s.request?.abort();clearTimeout(s.timer);
   video.onended=video.onwaiting=video.onplaying=video.onloadeddata=video.onerror=null;
   video.pause();video.hidden=true;canvas.hidden=true;
   if(s.url){video.removeAttribute('src');video.load();URL.revokeObjectURL(s.url);s.url=null}
 }
 function once(target,type,signal){
  return new Promise((resolve,reject)=>{
   const remove=()=>{target.removeEventListener(type,done);target.removeEventListener('error',fail);signal.removeEventListener('abort',fail)};
   function done(){remove();resolve()}
   function fail(){remove();reject(Error('Media operation interrupted'))}
   if(signal.aborted)return fail();
   signal.addEventListener('abort',fail);target.addEventListener(type,done);target.addEventListener('error',fail);
  });
 }
 async function bytes(p,a,b,signal){
  const r=await fetch('/videos/'+p.file,{headers:{Range:'bytes='+a+'-'+(b-1)},signal:AbortSignal.any([signal,AbortSignal.timeout(25000)])});
  if(r.status!==206)throw Error('Recording unavailable');
  const body=await r.arrayBuffer();if(body.byteLength!==b-a)throw Error('Short recording range');return body;
 }
 async function archive(s,p,time){
  const seq=s.seq,signal=s.request.signal;
  const valid=()=>session===s&&s.seq===seq;
  const k=Math.max(0,Math.min(p.offsets.length-2,Math.floor((time-p.start)/2000)));
  const base=p.start+2000*k;
  s.mode='file';s.base=base;
  note('Loading recorded video…');
  const ms=new MediaSource();
  const opened=once(ms,'sourceopen',signal);
  video.src=s.url=URL.createObjectURL(ms);video.muted=true;
  await opened;
  if(!valid())return;
  const sb=ms.addSourceBuffer('video/mp4; codecs="'+p.codec+'"');
  sb.timestampOffset=-k*2;
  if(s.cue)sb.appendWindowEnd=(s.last-base)/1000;
  const append=async b=>{if(!valid())return;const end=once(sb,'updateend',signal);sb.appendBuffer(b);await end};
  const init=await bytes(p,0,p.offsets[0],signal);await append(init);
  if(!valid())return;
  let cursor=k;
  video.onwaiting=()=>{if(valid())note('Buffering…')};
  video.onplaying=()=>{if(valid())note('')};
  video.onerror=()=>{if(valid())note('Playback interrupted. Seek to retry.')};
  video.onended=()=>{
    if(!valid())return;
    const next=s.parts.find(x=>x.start>=p.end-50&&x.file!==p.file);
    if(s.cue){s.paused=true;s.position=s.last;controls(s);note('End of clip')}
    else if(next)seek(s,next.start,false);
    else if(s.active)seek(s,p.end,false);
    else{s.paused=true;s.position=s.last;controls(s);note(s.cue?'End of clip':'End of recording')}
  };
  const until=s.cue?Math.min(p.offsets.length-1,Math.ceil((s.last-p.start)/2000)):p.offsets.length-1;
  while(valid()&&cursor<until){
   if(cursor>k&&(cursor-k)*2-video.currentTime>14){await wait(400);continue}
   if(video.currentTime>65&&sb.buffered.length&&sb.buffered.start(0)<video.currentTime-55){
     const done=once(sb,'updateend',signal);sb.remove(0,video.currentTime-30);await done;
   }
   const to=Math.min(cursor+(cursor===k?1:3),until);
   const data=await bytes(p,p.offsets[cursor],p.offsets[to],signal);
   if(!valid())return;
   await append(data);
   if(!valid())return;
   if(cursor===k){
     video.hidden=false;
     const local=Math.max(0,Math.min((time-base)/1000,(p.end-base)/1000-.05));
     video.currentTime=local;
     s.ready=true;note('');
     if(!s.paused&&!s.dragging)video.play().catch(()=>{if(valid())s.paused=true});
   }
   cursor=to;
  }
  if(valid()&&ms.readyState==='open')ms.endOfStream();
 }

 async function frames(s,seq){
  if(session!==s||seq!==s.seq)return;
  try{
    const r=await fetch('/replay/'+s.key+'/'+(s.live?'now':Math.round(s.position)),{signal:s.request.signal});
    if(!r.ok)throw Error('No fresh frame');
    if(seq!==s.seq)return;
    const n=k=>Number(r.headers.get('x-'+k));
    const t=n('time'),split=n('left-size');
    s.recent=n('first');s.delayed=n('age')>9000;
    if(s.active)s.last=Math.max(s.last,n('last'));
    if(s.live)s.position=s.last;
    if(!s.live&&s.position+1200<s.recent&&segment(s,s.position)){
      await r.body.cancel();seek(s,s.position,s.paused,true);return;
    }
    if(t!==s.stamp||canvas.hidden){
     const b=await r.blob(),imgs=await Promise.all([b.slice(0,split),b.slice(split)].map(blob=>createImageBitmap(blob)));
     try{
      if(seq!==s.seq)return;
      ctx.drawImage(imgs[0],0,0);ctx.drawImage(imgs[1],864,0);
      s.stamp=t;canvas.hidden=false;s.ready=true;
     }finally{imgs.forEach(i=>i.close())}
    }else await r.body.cancel();
    note(s.delayed&&s.active?'Waiting for a fresh frame…':'');
  }catch{if(seq===s.seq)note('Waiting for the game feed…')}
  if(seq===s.seq&&!s.paused)s.timer=setTimeout(()=>frames(s,seq),310);
 }
 function seek(s,time,paused=false,forceFile=false){
  if(session!==s||!s.last)return;
  stopMedia(s);list(false);s.ready=false;
  let target=Math.max(s.first,Math.min(s.last-(s.cue?100:0),time));
  s.live=s.active&&target>=s.last-100&&!paused;
  let p=segment(s,target);
  if(!p&&!(s.active&&target>=s.recent)){
    const next=s.parts.find(x=>x.start>target);
    if(s.active&&s.recent&&(!next||s.recent<=next.start)){
     target=Math.min(s.recent,s.last);s.live=target>=s.last-100&&!paused;
    }else if(next){p=next;target=p.start}
    else if(s.active){target=s.last;s.live=!paused}
    else if(s.parts.length){p=s.parts.at(-1);target=p.end-100}
  }
  s.position=target;s.paused=paused;s.request=new AbortController();
  const seq=s.seq;
  if(s.active&&!forceFile&&(s.live||target>=s.recent&&s.last-target<20000||!p)){
    s.mode='frames';s.tick=performance.now();frames(s,seq);
  }else if(p){
    archive(s,p,target).catch(e=>{
     if(s.seq===seq){
       s.paused=true;note('Unable to play this section. Seek to retry.');
       console.warn('Replay failed',e.message)
     }
    });
  }else note('No footage for this time.');
  controls(s);
 }
 function togglePlay(){
  const s=session;if(!s?.last)return;
  if(s.paused){
    if(s.mode==='file'&&s.ready&&!video.ended&&!video.error){
     s.paused=false;video.play().catch(()=>{s.paused=true});
    }else seek(s,s.position>=s.last-100&&!s.active?s.parts[0]?.start:s.position,false);
  }else{
   s.paused=true;s.live=false;
   if(s.mode==='file')video.pause();
   if(s.mode==='frames')clearTimeout(s.timer);
  }
  controls(s);
 }
 function tick(s){
  if(s!==session||!s.last)return;
  const now=performance.now();
  if(!s.dragging&&!s.paused&&s.ready){
   if(s.mode==='file')s.position=s.base+video.currentTime*1000;
   else if(!s.live){
    s.position=Math.min(s.last,s.position+now-s.tick);
    if(s.active&&s.position>=s.last)s.live=true;
   }
  }
  s.tick=now;
  controls(s);
 }
 async function timeline(s){
  if(session!==s)return;
  try{
    const r=await fetch('/timeline/'+s.id,{signal:AbortSignal.timeout(16000)});
    if(!r.ok)throw Error('Timeline unavailable');
    const t=await r.json();
    if(session!==s)return;
    const wasActive=s.active;
    const init=!s.loaded;
    s.nfl=t.sport==='NFL';if(s.cue&&s.nfl)dialog.querySelector('.rp-summary b').textContent='Touchdown clip';
    s.key=t.key;s.active=t.active;s.parts=t.segments;s.goals=t.goals;s.checked=t.checked;s.final=t.final;
    s.last=t.last||s.last;
    if(!s.last)throw Error('Waiting for footage');
    s.first=Math.min(t.puck||Infinity,s.parts[0]?.start||Infinity,t.started||s.last,...s.goals.filter(g=>g.time).map(g=>g.time));
    if(s.cue){
      const g=s.goals.find(g=>g.time===s.cue);
      const p=s.parts.find(p=>p.clip&&p.hits?.some(h=>h.time===s.cue))||segment(s,s.cue);
      if(!p||!g){note('Clip unavailable. Reopen Replays for the latest goals.');return}
      s.parts=[p];s.goals=[g];s.active=false;s.final=true;
      s.first=Math.max(p.start,s.cue-30000);s.last=Math.min(p.end,s.cue+30000);
    }
    if(s.active){
     const h=await fetch('/replay/'+s.key+'/window').catch(()=>null);
     if(session!==s)return;
     s.recent=h?.ok?Number(h.headers.get('x-first')):s.last;
    }else s.recent=Infinity;
    s.loaded=true;
    if(init){
      q('match').textContent=t.label;
      const selected=s.parts.find(p=>p.file===s.id);
      const cue=s.cue&&segment(s,s.cue);
      seek(s,cue?s.first:selected?.start||(s.active?s.last:s.parts[0]?.start||s.first));
    }else if(!s.active&&wasActive&&s.mode==='frames'&&s.parts.length){
      seek(s,Math.min(s.last-150,s.position),s.paused||s.live);
    }
    controls(s);
  }catch{
   if(session===s&&!s.loaded)note('Loading the game timeline…');
  }
  if(session===s&&(s.active||!s.loaded||!s.checked||!s.final||s.goals.some(g=>!g.time)))s.poll=setTimeout(()=>timeline(s),5000);
 }
 function close(){
  const s=session;if(!s)return;
  session=null;clearTimeout(s.poll);clearInterval(s.update);stopMedia(s);dialog.close();
  if(s.entered&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
  ctx.clearRect(0,0,canvas.width,canvas.height);
  s.previous?.focus({preventScroll:true});
 }
 function open(id,label,cue){
  if(session||!/^(\d+|[\w.-]+\.mp4)$/.test(id))return;
  const s=session={id,cue,seq:0,live:false,paused:false,first:0,last:0,position:0,parts:[],goals:[],previous:document.activeElement};
  dialog.querySelector('.rp-summary b').textContent=cue?'Goal clip':'Game timeline';
  list(false);q('marks').replaceChildren();q('bed').replaceChildren();q('match').textContent=label;
  q('flag').textContent='';q('time').textContent='';q('legend').textContent='';q('goals').textContent='Scores';
  q('action').textContent='Ⅱ Pause';q('span').textContent='00:00';q('offset').textContent='00:00';slider.value='0';
  canvas.hidden=true;video.hidden=true;note('Loading the game timeline…');
  dialog.showModal();q('action').focus();
  if(window.parent===window&&!document.fullscreenElement&&document.fullscreenEnabled){
    s.entered=true;document.documentElement.requestFullscreen().catch(()=>{s.entered=false});
  }
  s.update=setInterval(()=>tick(s),180);timeline(s);
 }
 q('goals').onclick=()=>list(q('list').hidden);
 q('back').onclick=close;
 q('action').onclick=canvas.onclick=video.onclick=togglePlay;
 q('start').onclick=()=>seek(session,session.first);
 q('live').onclick=()=>seek(session,session.last);
 function skip(ms){const s=session;seek(s,s.position+ms,s.paused)}
 q('prev').onclick=()=>skip(-10000);q('next').onclick=()=>skip(10000);
 slider.onpointerdown=()=>{const s=session;s.dragging=true;s.preview=s.position;s.wasPaused=s.paused;s.baseTime=s.first;video.pause()};
 slider.oninput=()=>{
  const s=session;
  if(s.dragging){s.preview=s.baseTime+Number(slider.value);controls(s)}
  else seek(s,s.first+Number(slider.value),s.paused);
 };
 function release(){
  const s=session;if(!s?.dragging)return;
  s.dragging=false;seek(s,s.preview,s.wasPaused);
 }
 slider.onchange=slider.onpointercancel=slider.onlostpointercapture=release;
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 document.addEventListener('fullscreenchange',()=>{if(session?.entered&&!document.fullscreenElement)close()});
 document.addEventListener('keydown',e=>{
  if(!session)return;
  e.stopImmediatePropagation();
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  switch(e.key){
   case 'Escape':close();break;
   case ' ':if(!e.repeat)togglePlay();break;
   case 'ArrowLeft':skip(-10000);break;
   case 'ArrowRight':skip(10000);break;
   case 'Home':seek(session,session.first);break;
   case 'End':seek(session,session.last);break;
   default:return;
  }
  e.preventDefault();
 },true);
 window.RinkReplay={open,get active(){return !!session}};
})();

// A live website observation only. The link opens the game, never an order.
(() => {
 const css=document.createElement('style');
 css.textContent=`
 .goalReviews{position:fixed;z-index:45;right:14px;top:64px;display:grid;gap:9px;width:min(355px,calc(100vw - 28px));max-height:72vh;overflow:auto;text-align:left;font:14px/1.4 "Segoe UI",system-ui,sans-serif}
 .goalReviews article{padding:14px;background:#0c1d29;border:1px solid #387561;border-left:4px solid #67e3bd;color:#edf7ff;border-radius:12px;box-shadow:0 8px 28px #0006}
 .goalReviews small{display:block;color:#77ebc5;font-size:12px;letter-spacing:.3px}
 .goalReviews strong{display:block;font-size:17px;margin:5px 0}
 .goalReviews p{margin:3px 0 10px;color:#c3d6e6;font-size:13px}
 .goalReviews a{display:block;border:0;text-align:center;background:#7cebc7;padding:8px 12px;border-radius:7px;color:#082821;font-weight:700;text-decoration:none}
 .goalReviews a:hover{background:#bdffe6}
 .goalReviews button{float:right;padding:0 5px;border:none;background:transparent;color:#e1eaf4;font-size:19px;cursor:pointer}
 #reviewInfo{color:#85d9c0;margin:0 0 6px}
 `;
 document.head.append(css);
 const dialog=document.getElementById('replayPlayer'),box=document.createElement('div');
 box.className='goalReviews';box.setAttribute('aria-live','polite');
 function mount(){(dialog.open?dialog:document.body).append(box)}
 mount();new MutationObserver(mount).observe(dialog,{attributes:true,attributeFilter:['open']});
 const cards=new Map(),dismissed=new Set();
 function remove(id){
  const card=cards.get(id);
  if(card){clearTimeout(card.timer);card.node.remove();cards.delete(id)}
 }
 function create(id,g,r){
  const node=document.createElement('article');
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;node.append(el);return el};
  const close=add('button','×');close.setAttribute('aria-label','Dismiss goal alert');
  close.onclick=()=>{dismissed.add(id);remove(id)};
  add('small','NHL GOAL  ·  '+g.label+'  '+r.score);
  add('strong',r.player+' ('+r.team+')  ·  1+ goal');
  const price=add('div','');
  add('p','Price may have moved. Check a limit below 50¢ and a total of $1 or less including fees.');
  const a=add('a','Review on Kalshi ↗');
  a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';
  const card={node,price};
  a.onclick=e=>{if(performance.now()>=card.until){e.preventDefault();remove(id)}};
  box.append(node);cards.set(id,card);return card;
 }
 window.showGoalReviews=(state,elapsed=0)=>{
  const keep=new Set();
  for(const g of state?.games||[]){
   const r=g.review;
   if(!r||state.paused||g.sport!=='NHL'||g.state!=='recording'||!(r.cents>0&&r.cents<50)||
      !/^https:\/\/kalshi\.com\/markets\/kxnhlgoal\/nhl-goalscorer\/kxnhlgoal-[a-z0-9]+$/.test(r.url))continue;
   const id=[g.key,r.score,r.player].join('/');
   const ms=Math.min(3500,r.expires-state.now)-elapsed;
   if(!(ms>0)||dismissed.has(id))continue;
   keep.add(id);
   const card=cards.get(id)||create(id,g,r);
   if(card.cents!==r.cents){
    card.price.textContent='Website shows YES '+r.cents+'¢';
    card.cents=r.cents;
   }
   card.until=performance.now()+ms;
   clearTimeout(card.timer);card.timer=setTimeout(()=>remove(id),ms);
  }
  for(const id of cards.keys())if(!keep.has(id))remove(id);
 };
})();
