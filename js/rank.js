// Pulsar - online leaderboards: per track + difficulty, and the Daily Run (Supabase RPC, no login)
'use strict';
// The publishable key is meant to be public: the table itself is locked, and the only access is
// the two RPC functions (pulsar_submit keeps each device's best; pulsar_board reads a top list).
const RANK_API='https://nzskcuubuelzlzxmiqch.supabase.co/rest/v1/rpc/',RANK_KEY='sb_publishable_MGA3SN0VURyoU4rLBYFkdw_iC30BPBj';
const rankDev=(()=>{let d=store.get('pulsar.device',null);
  if(!d){d=crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,()=>(Math.random()*16|0).toString(16));store.set('pulsar.device',d)}
  return d})();
const rk={name:store.get('pulsar.name',''),board:'track',ti:0,diff:'normal',rows:null,err:null,loading:false,key:'',at:0,pending:null};
const dayISO=()=>{const t=String(today());return t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6)};
function rpc(fn,args){
  return fetch(RANK_API+fn,{method:'POST',headers:{apikey:RANK_KEY,'Content-Type':'application/json'},body:JSON.stringify(args)})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)));
}

// ---------- submitting a finished run ----------
function rankSubmit(R){
  if(R.demo||R.tut||R.score<1)return;
  const sub={board:R.mode==='daily'?'daily':'track',track:R.trackId,diff:R.diff,day:dayISO(),score:Math.floor(R.score),phase:R.phase};
  if(!rk.name){R.net={st:'noname'};rk.pending=[sub,R];return}
  rankSend(sub,R);
}
function rankSend(sub,R){
  R.net={st:'wait'};rk.pending=null;
  rpc('pulsar_submit',{p_device:rankDev,p_name:rk.name,p_board:sub.board,p_track:sub.track,p_diff:sub.diff,p_day:sub.day,p_score:sub.score,p_phase:sub.phase})
    .then(n=>{R.net={st:'ok',rank:n};rk.at=0;if(overlay==='rank')rankLoad(true)})
    .catch(()=>{R.net={st:'err'}});
}
function rankStatus(R){
  const n=R.net;if(!n)return '';
  return n.st==='ok'?'ONLINE RANK #'+n.rank:n.st==='wait'?'SUBMITTING…':n.st==='noname'?'SET A NAME TO JOIN THE RANKING':'OFFLINE · NOT RANKED';
}
// nickname: 2-12 characters, asked with the browser prompt (works with touch keyboards too)
function rankAskName(){
  const n=prompt('Ranking nickname (2-12 characters)',rk.name||'');if(n==null)return;
  const t=n.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,12);if(t.length<2)return;
  rk.name=t;store.set('pulsar.name',t);
  if(rk.pending)rankSend(...rk.pending);else if(overlay==='rank')rankLoad(true);
}

// ---------- the RANKING overlay ----------
const rankTrack=()=>rk.board==='daily'?TRACKS[dailyTrack()]:TRACKS[rk.ti];
function openRank(R){
  if(R){rk.board=R.mode==='daily'?'daily':'track';rk.ti=Math.max(0,TRACKS.findIndex(T=>T.id===R.trackId));rk.diff=R.diff}
  else{rk.board='track';rk.ti=selTrack;rk.diff=cfg.diff}
  openOverlay('rank');rankLoad();
}
function rankLoad(force){
  const T=rankTrack(),key=[rk.board,T.id,rk.diff,rk.board==='daily'?dayISO():''].join('|'),now=performance.now();
  if(!force&&key===rk.key&&rk.rows&&now-rk.at<20000)return;
  rk.key=key;rk.loading=true;rk.err=null;if(!force)rk.rows=null;
  rpc('pulsar_board',{p_device:rankDev,p_board:rk.board,p_track:T.id,p_diff:rk.diff,p_day:dayISO(),p_limit:50})
    .then(rows=>{if(rk.key===key){rk.rows=rows;rk.at=performance.now()}})
    .catch(()=>{if(rk.key===key){rk.err='OFFLINE · COULD NOT LOAD THE RANKING';rk.rows=null}})
    .finally(()=>{if(rk.key===key)rk.loading=false});
}
function drawRank(){
  const w=Math.min(640,VW-32),h=Math.min(viewH-32,660),x=VW/2-w/2,y=Math.max(16,viewH/2-h/2),P=24,T=rankTrack();
  box(x,y,w,h,0.94,0.2,14);
  label('RANKING',x+P,y+30,11,ink(0.85));label('ESC · BACK',x+w-P,y+30,9,ink(0.35),'right');hline(x+P,x+w-P,y+50,0.2);
  // board tabs, then track and difficulty pickers
  const tw=(w-P*2-12)/2;
  // tabs: the selected one is a solid block (hover style), without the primary button's arrow
  btn('rk:board:track',x+P,y+64,tw,36,'TRACKS',false,rk.board==='track'||undefined);btn('rk:board:daily',x+P+tw+12,y+64,tw,36,'DAILY · '+dayISO(),false,rk.board==='daily'||undefined);
  const py=y+112,dw=Math.min(190,w*0.34),tw2=w-P*2-dw-12;
  if(rk.board==='track'){btn('rk:trk:-1',x+P,py,32,32,'‹',false);btn('rk:trk:1',x+P+tw2-32,py,32,32,'›',false)}
  g.font=FM(13,700);g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink();fitFont(T.name.toUpperCase(),s=>FM(s,700),13,tw2-80);g.fillText(T.name.toUpperCase(),x+P+tw2/2,py+16);
  const dx=x+w-P-dw;btn('rk:diff:-1',dx,py,32,32,'‹',false);btn('rk:diff:1',dx+dw-32,py,32,32,'›',false);
  g.font=FM(12,700);g.textAlign='center';g.fillStyle=ink();g.fillText(DIFFS[rk.diff].n,dx+dw/2,py+16);
  // list
  const ly=y+164,fy=y+h-66,rh=viewH<700?22:26,max=Math.max(3,Math.floor((fy-ly-62)/rh));
  label('#',x+P,ly,9,ink(0.4));label('NAME',x+P+56,ly,9,ink(0.4));label('PHASE',x+w-P-150,ly,9,ink(0.4),'right');label('SCORE',x+w-P,ly,9,ink(0.4),'right');hline(x+P,x+w-P,ly+12,0.2);
  const msg=rk.err||(rk.loading&&!rk.rows?'LOADING…':rk.rows&&!rk.rows.length?'NO SCORES YET · BE THE FIRST':'');
  if(msg)label(msg,VW/2,ly+44,10,ink(0.5),'center');
  if(rk.rows&&rk.rows.length){
    let list=rk.rows.slice(0,max);const mine=rk.rows.find(r=>r.me);
    if(mine&&!list.includes(mine)){list=list.slice(0,max-1);list.push(null,mine);list=list.slice(-(max+1))}
    list.forEach((r,i)=>{const ry=ly+28+i*rh;
      if(!r){label('···',x+P+56,ry,10,ink(0.35));return}
      if(r.me){g.fillStyle=ink();g.fillRect(x+P-8,ry-rh/2+1,w-P*2+16,rh-2)}
      const c=r.me?paper():ink(r.rank<=3?1:0.8);
      g.font=FM(12,700);g.textAlign='left';g.textBaseline='middle';g.fillStyle=c;g.fillText(pad2(r.rank),x+P,ry);
      fitFont(r.name,s=>FM(s,r.rank<=3?700:500),13,w-P*2-56-230);g.fillText(r.name,x+P+56,ry);
      g.font=FM(12,500);g.textAlign='right';g.fillText(pad2(r.phase+1),x+w-P-150,ry);
      g.font=FM(13,700);g.fillText(fmt(r.score),x+w-P,ry)});
    label(rk.rows[0].total+' PLAYERS',x+P,fy-14,9,ink(0.4));
  }
  const bw=(w-P*2-12)/2;
  btn('rk:name',x+P,fy,bw,44,rk.name?'NAME · '+rk.name:'SET NAME',!rk.name);
  btn('back',x+P+bw+12,fy,bw,44,'DONE',!!rk.name);
}
function rankPress(b){
  if(!b)return;
  if(b.id==='back'){SFX.ui();closeOverlay();return}
  if(b.id==='rk:name'){SFX.ui();rankAskName();return}
  const [,k,v]=b.id.split(':');SFX.ui();
  if(k==='board')rk.board=v;
  else if(k==='trk')rk.ti=(rk.ti+(+v)+TRACKS.length)%TRACKS.length;
  else if(k==='diff')rk.diff=DIFF_ORDER[(DIFF_ORDER.indexOf(rk.diff)+(+v)+3)%3];
  rankLoad();
}
function rankKey(e){
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){if(rk.board==='track'){rk.ti=(rk.ti+(e.code==='ArrowRight'?1:TRACKS.length-1))%TRACKS.length;rankLoad()}return true}
  if(e.code==='ArrowUp'||e.code==='ArrowDown'){rk.diff=DIFF_ORDER[(DIFF_ORDER.indexOf(rk.diff)+(e.code==='ArrowDown'?1:2))%3];rankLoad();return true}
  if(e.code==='Tab'){rk.board=rk.board==='track'?'daily':'track';rankLoad();return true}
  return false;
}
