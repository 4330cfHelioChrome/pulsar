// Pulsar - overlay screens: SETTINGS, PROGRESS (level, unlocks, achievements), CALIBRATION, RANKING (js/rank.js); achievement toasts
'use strict';
let overlay=null,overlayFrom=null;
const calib={t0:0,iv:0.5,n:28,taps:[],result:null};
function openOverlay(id){
  overlayFrom=overlay;overlay=id;
  if(id==='calib')calibStart();
}
function closeOverlay(){
  const was=overlay;overlay=null;
  if(was==='calib'){overlay='settings';if(state==='menu')startPreview();return}
  if(overlayFrom&&overlayFrom!==was){overlay=overlayFrom;overlayFrom=null}
}

// ---------- settings ----------
const onOff=v=>v?'ON':'OFF';
const SET_ROWS=[
  {k:'diff',n:'DIFFICULTY',v:()=>DIFFS[cfg.diff].n,ch:d=>{cfg.diff=DIFF_ORDER[(DIFF_ORDER.indexOf(cfg.diff)+d+3)%3]},menuOnly:true},
  {k:'music',n:'MUSIC VOLUME',v:()=>Math.round(cfg.music*100)+'%',ch:d=>{cfg.music=clamp(Math.round((cfg.music+d*0.1)*10)/10,0,1);applyVolumes()}},
  {k:'sfx',n:'EFFECT VOLUME',v:()=>Math.round(cfg.sfx*100)+'%',ch:d=>{cfg.sfx=clamp(Math.round((cfg.sfx+d*0.1)*10)/10,0,1);applyVolumes();SFX.ui()}},
  {k:'fx',n:'VISUAL EFFECTS',v:()=>['LOW','MEDIUM','FULL'][cfg.fx],ch:d=>{cfg.fx=clamp(cfg.fx+d,0,2)}},
  {k:'shake',n:'SCREEN SHAKE',v:()=>onOff(cfg.shake),ch:()=>{cfg.shake=!cfg.shake}},
  {k:'flash',n:'FLASHES & INVERSION',v:()=>onOff(cfg.flash),ch:()=>{cfg.flash=!cfg.flash}},
  {k:'ghost',n:'GHOST OF BEST RUN',v:()=>onOff(cfg.ghost),ch:()=>{cfg.ghost=!cfg.ghost}},
  {k:'skin',n:'SHIP',v:()=>SKINS.find(s=>s.id===cfg.skin).n,ch:d=>cycleOwned(SKINS,'skin',d)},
  {k:'trail',n:'TRAIL',v:()=>TRAILS.find(s=>s.id===cfg.trail).n,ch:d=>cycleOwned(TRAILS,'trail',d)},
  {k:'offset',n:'AUDIO OFFSET',v:()=>(cfg.offset>0?'+':'')+cfg.offset+' MS',ch:d=>{cfg.offset=clamp(cfg.offset+d*5,-250,250)}}
];
function cycleOwned(list,key,d){
  const own=list.filter(s=>level()>=s.lv);let i=own.findIndex(s=>s.id===cfg[key]);i=(i+d+own.length)%own.length;cfg[key]=own[i].id;
}
function drawSettings(){
  const w=Math.min(640,VW-32),rh=viewH<760?36:42,rows=SET_ROWS.length,h=rows*rh+150,x=VW/2-w/2,y=Math.max(16,viewH/2-h/2);
  box(x,y,w,h,0.92,0.2,14);
  label('SETTINGS',x+24,y+30,11,ink(0.85));label('ESC · BACK',x+w-24,y+30,9,ink(0.35),'right');hline(x+24,x+w-24,y+50,0.2);
  SET_ROWS.forEach((r,i)=>{
    const ry=y+64+i*rh,cy=ry+rh/2,dis=r.menuOnly&&state!=='menu';
    label(r.n,x+24,cy,10,ink(dis?0.25:0.6));
    const vx=x+w-24-200;
    if(!dis){btn('cfg:'+r.k+':-1',vx,cy-14,28,28,'‹',false);btn('cfg:'+r.k+':1',vx+172,cy-14,28,28,'›',false)}
    g.font=FM(13,700);g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink(dis?0.3:1);g.fillText(r.v(),vx+100,cy);
    if(i<rows-1)hline(x+24,x+w-24,ry+rh,0.08);
  });
  const by=y+h-66,bw=(w-48-24)/3;
  btn('calib',x+24,by,bw,44,'CALIBRATE',false);
  btn('tutorial',x+36+bw,by,bw,44,'TUTORIAL',false);
  btn('back',x+48+bw*2,by,bw,44,'DONE',true);
  if(state!=='menu'){g.fillStyle=paper(0.6);g.fillRect(x+24,by,bw*2+12,44)}
}
function settingsPress(b){
  if(!b)return;
  if(b.id.startsWith('cfg:')){const [,k,d]=b.id.split(':'),r=SET_ROWS.find(r=>r.k===k);r.ch(+d);saveCfg();if(k!=='sfx')SFX.ui();return}
  if(b.id==='back'){SFX.ui();closeOverlay();return}
  if(state!=='menu')return;
  if(b.id==='calib'){SFX.ui();openOverlay('calib');return}
  if(b.id==='tutorial'){SFX.ui();overlay=null;startTutorial()}
}

// ---------- progress: level, unlock road, achievements ----------
function drawProgress(){
  const w=Math.min(860,VW-32),cols=VW>=820?2:1,rows=Math.ceil(ACH.length/cols),rh=viewH<760?24:30,h=Math.min(viewH-32,190+rows*rh+70),x=VW/2-w/2,y=Math.max(16,viewH/2-h/2);
  box(x,y,w,h,0.94,0.2,14);
  label('PROGRESS',x+24,y+30,11,ink(0.85));label('ESC · BACK',x+w-24,y+30,9,ink(0.35),'right');hline(x+24,x+w-24,y+50,0.2);
  const lv=levelOf(profile.xp);
  g.font=FD(40);g.textAlign='left';g.textBaseline='middle';g.fillStyle=ink();g.fillText('LV '+lv.L,x+24,y+88);
  const bx=x+170,bw=w-194;label(fmt(lv.into)+' / '+fmt(lv.need)+' XP',bx,y+78,10,ink(0.6));label(profile.runs+' RUNS · '+(profile.bossKills||0)+' CORES',bx+bw,y+78,10,ink(0.4),'right');
  hline(bx,bx+bw,y+96,0.2);g.fillStyle=ink();g.fillRect(bx,y+95,bw*lv.into/lv.need,3);
  // next unlocks
  let nx=[];for(let L=lv.L+1;L<lv.L+12&&nx.length<3;L++)for(const u of unlocksAt(L))if(nx.length<3)nx.push('LV '+L+' · '+u);
  label(nx.length?'NEXT  '+nx.join('   ·   '):'EVERYTHING UNLOCKED',x+24,y+128,9,ink(0.55));
  const got=ACH.filter(a=>profile.ach[a.id]).length;
  label('ACHIEVEMENTS',x+24,y+160,10,ink(0.85));label(got+' / '+ACH.length,x+w-24,y+160,10,ink(0.5),'right');hline(x+24,x+w-24,y+174,0.2);
  const cw=(w-48)/cols;
  ACH.forEach((a,i)=>{const c=i%cols,r=Math.floor(i/cols),ax=x+24+c*cw,ay=y+192+r*rh,on=!!profile.ach[a.id];
    if(ay>y+h-70)return;
    if(on){g.fillStyle=ink();g.fillRect(ax,ay-6,12,12)}else{g.strokeStyle=ink(0.4);g.lineWidth=1;g.strokeRect(ax+0.5,ay-5.5,11,11)}
    label(a.n,ax+22,ay,10,ink(on?1:0.45));
    const tx=ax+22+Math.min(160,cw*0.42);fitFont(a.d,s=>FM(s,400),11,ax+cw-tx-18);g.textAlign='left';g.fillStyle=ink(on?0.6:0.3);g.fillText(a.d,tx,ay)});
  btn('back',x+w-24-160,y+h-58,160,42,'DONE',true);
}

// ---------- calibration: tap along with a click track; the median offset becomes the audio offset ----------
function calibStart(){
  initAudio();if(!AC)return;if(AC.state==='suspended')AC.resume();
  mus.preview=false;musicReset(0.55);
  calib.taps=[];calib.result=null;calib.t0=AC.currentTime+0.6;
  for(let i=0;i<calib.n;i++)I.click(calib.t0+i*calib.iv);
}
function calibTap(evT){
  if(!AC)return;const t=clockSec(evT)-calib.t0,i=Math.round(t/calib.iv);if(i<4||i>=calib.n)return;
  const off=t-i*calib.iv;if(Math.abs(off)>0.25)return;calib.taps.push(off);
  if(calib.taps.length>=6){const s=[...calib.taps].sort((a,b)=>a-b);calib.result=s[Math.floor(s.length/2)]}
}
function drawCalib(){
  const w=Math.min(640,VW-32),h=420,x=VW/2-w/2,y=viewH/2-h/2;
  box(x,y,w,h,0.94,0.2,14);
  label('CALIBRATE AUDIO OFFSET',x+24,y+30,11,ink(0.85));label('ESC · BACK',x+w-24,y+30,9,ink(0.35),'right');hline(x+24,x+w-24,y+50,0.2);
  const now=AC?clockSec()-calib.t0:0,i=Math.floor(now/calib.iv),f=now/calib.iv-i,running=now>-0.6&&i<calib.n;
  g.font=FM(13,400);g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink(0.75);
  g.fillText(i<4?'listen to the clicks…':running?'tap / click / space on every click':'done',VW/2,y+80);
  // beat lamp
  const cx=VW/2,cy=y+170,k=running&&now>=0?Math.exp(-f*6):0;
  g.strokeStyle=ink(0.4);g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,46,0,TAU);g.stroke();
  g.fillStyle=ink(0.1+0.9*k);g.beginPath();g.arc(cx,cy,14+k*28,0,TAU);g.fill();
  label(running&&i>=0?pad2(Math.min(i+1,calib.n))+' / '+calib.n:'',cx,cy+66,9,ink(0.4),'center');
  // timeline of taps: −150 ms (early) … +150 ms (late)
  const tx=x+40,tw=w-80,ty=y+270;hline(tx,tx+tw,ty,0.3);vline(tx+tw/2,ty-10,ty+10,0.6);
  label('EARLY',tx,ty+20,9,ink(0.4));label('LATE',tx+tw,ty+20,9,ink(0.4),'right');label('0',tx+tw/2,ty+20,9,ink(0.5),'center');
  for(const o of calib.taps){const px=tx+tw/2+clamp(o/0.15,-1,1)*tw/2;g.fillStyle=ink(0.8);g.fillRect(px-1,ty-8,2,16)}
  const res=calib.result;
  label(res==null?'NEED 6 TAPS':'MEASURED '+(res>0?'+':'')+Math.round(res*1000)+' MS',VW/2,ty+48,11,ink(res==null?0.4:1),'center');
  const by=y+h-66,bw=(w-48-24)/3;
  btn('retry',x+24,by,bw,44,'AGAIN',false);
  btn('back',x+36+bw,by,bw,44,'CANCEL',false);
  btn('save',x+48+bw*2,by,bw,44,'SAVE',true);
  if(res==null){g.fillStyle=paper(0.6);g.fillRect(x+48+bw*2,by,bw,44)}
}
function calibPress(b,evT){
  if(!b)return calibTap(evT);
  if(b.id==='retry'){SFX.ui();calibStart()}
  else if(b.id==='back'){SFX.ui();closeOverlay()}
  else if(b.id==='save'&&calib.result!=null){cfg.offset=clamp(Math.round(calib.result*1000/5)*5,-250,250);saveCfg();achv('calib');SFX.ui();closeOverlay()}
}

// ---------- routing ----------
function drawOverlayScreen(){
  if(!overlay)return;buttons=[];
  g.fillStyle=paper(0.75);g.fillRect(0,0,VW,viewH);
  if(overlay==='settings')drawSettings();else if(overlay==='progress')drawProgress();else if(overlay==='calib')drawCalib();else if(overlay==='rank')drawRank();
}
function overlayPress(pt,evT){
  const b=hitBtn(pt);
  if(overlay==='calib')return calibPress(b,evT);
  if(overlay==='settings')return settingsPress(b);
  if(overlay==='rank')return rankPress(b);
  if(overlay==='progress'){if(b&&b.id==='back'){SFX.ui();closeOverlay()}}
}
function overlayKey(e){
  if(e.code==='Escape'){closeOverlay();return true}
  if(overlay==='rank'&&rankKey(e))return true;
  if(overlay==='calib'&&(e.code==='Space'||e.code==='Enter')&&!e.repeat){calibTap(e.timeStamp);return true}
  return e.code==='Space';
}

// ---------- achievement toasts ----------
function drawToasts(){
  toasts.forEach((T,i)=>{
    const k=T.t,inK=Math.min(1,k*5),outK=k>2.7?(k-2.7)/0.5:0,w=Math.min(320,VW-32),h=48,x=VW-16-w+(1-inK+outK)*(w+24),y=state==='menu'&&!overlay?viewH-130-i*(h+8):(VW>=820?112:150)+i*(h+8);
    box(x,y,w,h,0.94,0.3,8);tag('ACHIEVEMENT',x+12,y+15,8);
    label(T.a.n,x+12,y+34,10,ink());g.font=FM(10,400);g.textAlign='right';g.fillStyle=ink(0.5);g.fillText(T.a.d,x+w-12,y+34);
  });
}
