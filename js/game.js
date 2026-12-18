// Pulsar - run state, procedural formations, gameplay, input, update
'use strict';
// ---------- run state ----------
function newRun(mode,demo){
  const seed=mode==='daily'?(today()*2654435761)>>>0:(Math.random()*1e9)|0;
  return{mode,demo,seed,rng:mulberry(seed),trackId:track.id,beat:-2,x:VW*0.5,y:viewH*0.5,tx:VW*0.5,ty:viewH*0.5,pulse:0,
    hp:100,inv:-99,score:0,disp:0,bump:0,combo:0,mult:1,maxMult:1,phase:0,phaseHit:false,
    ents:[],ems:[],trail:[],cool:-9,ch:3,od:0,odUntil:-99,lastPulseQ:-1,
    notes:0,converted:0,perfects:0,pulses:0,bestChain:0,chain:0,chainT:0,hits:0,t0:0,
    diff:cfg.diff,phaseLog:[],odCount:0,gm:'drift',obs:[],spokes:[],pend:[],lastSide:1,lastSpike:-9,lastShard:-9,lastSpoke:-9,grav:1,ry:0,ang:0,odir:1,morph:0,mx0:0,my0:0,dodges:0};
}
let state='menu',paused=false,run=null,demo=null,overAt=0,rankPlayed=false;
let selTrack=clamp(store.get('pulsar.track',0)|0,0,TRACKS.length-1);
const input={keys:{},px:null,py:null,ox:0,oy:0,touch:false,mouse:false,moveId:null};
const fx={shake:0,flash:0,flashC:'236,234,228',glitch:0,banner:null,hue:0,zoom:0,hurt:0,portal:0};
let parts=[],rings=[],pops=[],bolts=[],buttons=[];
// best scores per track and difficulty (NORMAL keeps the original keys)
const dsuf=d=>d&&d!=='normal'?'.'+d:'';
const bestKey=(m,d=cfg.diff)=>(m==='daily'?'pulsar.daily.'+today():'pulsar.best.'+track.id)+dsuf(d);
const bestOf=t=>store.get('pulsar.best.'+t.id+dsuf(cfg.diff),0);
{const o=store.get('pulsar.best',null);if(o!=null&&store.get('pulsar.best.neon',null)==null)store.set('pulsar.best.neon',o)}
// Time (s) of the audio currently leaving the speakers. currentTime only advances per audio buffer,
// so interpolate from the last output timestamp with performance.now() for ms-accurate judging.
function clockSec(at){
  const now=at??performance.now();
  if(!AC)return now/1000;
  if(AC.state==='running'&&AC.getOutputTimestamp){const ts=AC.getOutputTimestamp();if(ts.performanceTime>0)return ts.contextTime+(now-ts.performanceTime)/1000}
  return AC.currentTime-(AC.outputLatency||AC.baseLatency||0)-(performance.now()-now)/1000;
}
function startDemo(){
  demo=newRun('free',true);
  if(mus.preview&&AC){demo.t0=mus.t0;demo.audio=true}else{demo.t0=performance.now()/1000+0.3;demo.audio=false}
}
function startPreview(){
  initAudio();if(!AC)return startDemo();
  if(AC.state==='suspended')AC.resume();
  const t=AC.currentTime;musicReset(0.0001);music.gain.linearRampToValueAtTime(0.5,t+0.5);
  mus.preview=true;mus.step=0;mus.t0=t+0.1;mus.next=mus.t0;startDemo();
}
let swapTimer=0;
function chooseTrack(i){
  selTrack=(i+TRACKS.length)%TRACKS.length;store.set('pulsar.track',selTrack);SFX.ui();if(state==='menu')wipe('slice',0.5);
  clearTimeout(swapTimer);
  const swap=()=>{if(state!=='menu')return;setTrack(selTrack);fx.hue=hueOf(0);if(mus.preview)startPreview();else startDemo()};
  // old track winds down like a tape stop, then the new one starts
  if(AC&&mus.preview){if(!mus.stop)windDown(0.5);swapTimer=setTimeout(swap,480)}else swap();
}
function toMenu(){
  state='menu';paused=false;post.ripples=[];wipe('iris',0.65);setTrack(selTrack);
  if(AC){if(AC.state==='suspended')AC.resume();startPreview()}else startDemo();
}
function startRun(mode){
  initAudio();if(AC&&AC.state==='suspended')AC.resume();
  mus.preview=false;setTrack(mode==='daily'?dailyTrack():selTrack);
  run=newRun(mode,false);
  const now=AC?AC.currentTime:performance.now()/1000;
  run.t0=now+0.12+2*SPB;
  if(AC){musicReset(0.55);mus.step=-8;mus.next=run.t0-2*SPB}
  run.best=store.get(bestKey(mode,run.diff),0);ghostLoad(run);
  if(input.px!=null&&input.mouse){run.tx=input.px;run.ty=input.py}
  state='play';paused=false;parts=[];rings=[];pops=[];bolts=[];post.ripples=[];wipe('blinds',0.6);fx.hue=hueOf(0);
  fx.banner={t:0,a:track.name.toUpperCase(),b:track.genre+'  ·  '+track.bpm+' BPM  ·  move & tap on the beat'};
}
function gameOver(){
  state='over';overAt=performance.now();rankPlayed=false;
  const R=run;R.rank=RANKS.filter(r=>R.score>=r[1]).pop();
  R.newBest=R.score>R.best;if(R.newBest)store.set(bestKey(R.mode,R.diff),Math.floor(R.score));
  finishRun(R);rankSubmit(R);
  windDown(2.2);
  SFX.over();burst(R.x,R.y,120,'192,191,186',10);ring(R.x,R.y,'192,191,186',30,0.8,10);ring(R.x,R.y,'236,234,228',50,0.6,4);
  wipe('shutter',0.75);ripple(R.x,R.y,Math.hypot(VW,viewH),0.9,90);
  fx.shake=30;fx.flash=0.8;fx.flashC='187,185,181';fx.glitch=0.7;fx.zoom=0.08;
}
// PLAY / DAILY from the menu: first launch goes through the tutorial; locked tracks can't be started
function playPressed(mode){
  if(!profile.tut&&mode==='free')return startTutorial();
  startRun(mode);
}
function setPause(v){
  if(state!=='play'||paused===v)return;
  paused=v;if(AC){v?AC.suspend():AC.resume()}
  if(v)run.pauseAt=clockSec();else if(!AC)run.t0+=clockSec()-run.pauseAt;
}

// ---------- effects ----------
function burst(x,y,n,c,sp,big){for(let i=0;i<n&&parts.length<1000;i++){const a=Math.random()*TAU,v=(0.3+Math.random())*sp*60;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:0,ml:0.4+Math.random()*0.6,c,s:(big?3:2)+Math.random()*3,st:Math.random()<0.4})}}
function ring(x,y,c,vr,ml=0.6,w=6,disc=false,dash=null,delay=0){rings.push({x,y,r:6,vr:vr*30,l:-delay,ml,c,w,disc,dash})}
function pop(txt,c,size,x,y){if(pops.length<40)pops.push({x,y:y-20,txt,c,size,l:0,ml:0.9})}
function bolt(a,b){if(bolts.length<80)bolts.push({x1:a.x,y1:a.y,x2:b.x,y2:b.y,l:0,ml:0.18,seed:Math.random()*99})}

// ---------- formations (procedural, beat-synced) ----------
// entity: x,y,vx,vy (px per beat), k: 0 note, 1 shard, 2 converted (gold); spin: velocity rotation rad/beat
function ent(R,x,y,a,sp,k,spin=0){sp*=SPD*D().spd;if(R.ents.length<560)R.ents.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,k,spin,age:0,rot:Math.random()*TAU,chain:-1})}
function farPoint(R,minD){
  const r=R.rng;for(let i=0;i<12;i++){const x=80+r()*(VW-160),y=80+r()*(viewH-160);if(Math.hypot(x-R.x,y-R.y)>minD)return[x,y]}
  return[R.x<VW/2?VW-120:120,R.y<viewH/2?viewH-120:120];
}
function edgeStart(R){
  const r=R.rng,side=(r()*4)|0;
  if(side===0)return{side,x:-30,y:r()*viewH,a:0,len:viewH,ax:'y'};
  if(side===1)return{side,x:VW+30,y:r()*viewH,a:Math.PI,len:viewH,ax:'y'};
  if(side===2)return{side,x:r()*VW,y:-30,a:Math.PI/2,len:VW,ax:'x'};
  return{side,x:r()*VW,y:viewH+30,a:-Math.PI/2,len:VW,ax:'x'};
}
const FORMS={
  burst(R,b,p,sh){const [x,y]=farPoint(R,230);R.ems.push({type:'burst',x,y,at:b+1,n:14+Math.min(p,6)*3,every:R.rng()<0.5?2:3,off:R.rng()*TAU,sp:150+p*12,sh,born:b})},
  spiral(R,b,p,sh){const [x,y]=farPoint(R,260);R.ems.push({type:'spiral',x,y,at:b+1,until:b+5,next:b+1,step:p>=3?0.25:0.5,ang:R.rng()*TAU,spin:(R.rng()<0.5?-1:1)*(0.55+R.rng()*0.3),arms:p>=4?3:2,sp:140+p*10,sh,born:b})},
  rain(R,b,p,sh){const e=edgeStart(R);R.ems.push({type:'rain',edge:e,x:e.x,y:e.y,at:b+1,sp:120+p*10,sh,born:b})},
  snake(R,b,p){
    const e=edgeStart(R),a=e.a+(R.rng()-0.5)*0.6,c=e.ax==='y'?viewH*(0.2+R.rng()*0.6):VW*(0.2+R.rng()*0.6);
    const x=e.ax==='y'?e.x:c,y=e.ax==='y'?c:e.y,w=(R.rng()<0.5?-1:1)*1.4;
    for(let i=0;i<10;i++){const k=i*16;ent(R,x-Math.cos(a)*k,y-Math.sin(a)*k,a,170,0,w*Math.sin(i*0.6)*0.3)}
  },
  bloom(R,b,p,sh){const [x,y]=farPoint(R,250);R.ems.push({type:'bloom',x,y,at:b+1,n:8+Math.min(p,5),sp:110+p*8,sh,born:b})},
  comet(R,b,p,sh){const e=edgeStart(R);R.ems.push({type:'comet',edge:e,x:e.x,y:e.y,at:b+1,until:b+3,next:b+1,step:0.5,sp:200+p*12,sh,born:b})}
};
function spawnBeat(R,b){
  const p=phaseOf(b),ib=b%PB,r=R.rng;
  if(b+4>=2&&modeOf(phaseOf(b+4))==='runner')genRunner(R,b+4);
  if(b+2>=2&&modeOf(phaseOf(b+2))==='orbit')genOrbit(R,b+2);
  if(b<2)return;
  if(modeOf(p)==='orbit')return spawnOrbitNow(R,b);
  if(modeOf(p)==='boss')return bossBeat(R,b,p);
  if(modeOf(p)!=='drift')return;
  if(ib>=28){if(ib===28||ib===30)FORMS.snake(R,b,p);return} // build-up: rewards only
  const sh=Math.min(0.5+p*0.06,0.8);
  if(ib===0&&p>0){FORMS.bloom(R,b,p,sh);FORMS.burst(R,b,p,sh);return}
  const dens=Math.min(0.9+p*0.2,2.4)*D().dens;
  let n=Math.floor(dens)+(r()<dens%1?1:0);
  if(b%8===4)FORMS.snake(R,b,p);
  const pool=['burst','rain','burst','snake'];
  if(p>=1)pool.push('spiral','rain','comet');
  if(p>=2)pool.push('bloom','spiral');
  if(p>=4)pool.push('comet','bloom');
  while(n--)FORMS[pool[(r()*pool.length)|0]](R,b,p,sh);
}
function runEmitter(R,E,b){
  if(b<E.at)return true;
  const kind=i=>(E.every?(i%E.every===0?0:1):(R.rng()<E.sh?1:0));
  if(E.type==='burst'){for(let i=0;i<E.n;i++)ent(R,E.x,E.y,E.off+i/E.n*TAU,E.sp,kind(i));ring(E.x,E.y,'195,193,188',8,0.4,3);return false}
  if(E.type==='bloom'){for(let i=0;i<E.n;i++){ent(R,E.x,E.y,i/E.n*TAU,E.sp,kind(i),0.6);ent(R,E.x,E.y,(i+0.5)/E.n*TAU,E.sp*0.8,kind(i+1),-0.6)}ring(E.x,E.y,'195,193,188',8,0.4,3);return false}
  if(E.type==='rain'){
    const e=E.edge,n=Math.round(e.len/46),gap=(R.rng()*(n-4)|0)+2;
    for(let i=0;i<n;i++){const t=(i+0.5)/n*e.len,inGap=Math.abs(i-gap)<=1;ent(R,e.ax==='y'?e.x:t,e.ax==='y'?t:e.y,e.a,E.sp,inGap?0:(R.rng()<E.sh?1:0))}
    return false;
  }
  while(E.next<=b&&E.next<E.until){
    if(E.type==='spiral'){for(let a=0;a<E.arms;a++)ent(R,E.x,E.y,E.ang+a/E.arms*TAU,E.sp,R.rng()<E.sh?1:0);E.ang+=E.spin}
    else if(E.type==='comet'){const a=Math.atan2(R.y-E.y,R.x-E.x);for(let i=-1;i<=1;i++)ent(R,E.x,E.y,a+i*0.22,E.sp,i===0?0:1)}
    E.next+=E.step;
  }
  return b<E.until;
}

// ---------- gameplay ----------
function addScore(R,v){if(!R.demo)v*=D().score;R.score+=v;R.bump=Math.min(1,R.bump+0.25+v/2000)}
function addCombo(R,n){
  R.combo+=n;const m=1+Math.min(7,Math.floor(R.combo/40));
  if(m>R.mult){R.mult=m;R.maxMult=Math.max(R.maxMult,m);
    if(!R.demo){pop('x'+m+'!','224,222,216',42,R.x+20,R.y-30);SFX.up(m);fx.flash=Math.max(fx.flash,0.2);fx.flashC='225,223,217';
      if(m===8){fx.banner={t:0,a:'x8 MAX',b:'full multiplier · don\'t get hit',small:true};achv('mult8')}}
    ring(R.x,R.y,'225,223,217',16)}
}
function hit(R){
  if(R.demo)return;
  if(R.tut){R.hits++;R.phaseHit=true;R.inv=R.beat+1;fx.hurt=1;fx.shake=10;SFX.hit();pop('TRY AGAIN',INK,24,R.x+20,R.y);return}
  R.hp-=D().dmg;R.hits++;R.phaseHit=true;R.combo=0;R.mult=1;R.inv=R.beat+1.5;
  if(!R.demo)ripple(R.x,R.y,180,0.32,36);
  fx.shake=20;fx.flash=0.5;fx.flashC='182,180,176';fx.glitch=0.4;fx.hurt=1;
  burst(R.x,R.y,40,'188,186,181',7);SFX.hit();
  for(const e of R.ents)if(e.k===1&&Math.hypot(e.x-R.x,e.y-R.y)<120){e.dead=true;burst(e.x,e.y,4,'192,190,185',3)}
  if(R.hp<=0){R.hp=0;gameOver()}else pop('-HARMONY','194,193,188',26,R.x+20,R.y);
}
// auto: pulses fired by overdrive or the demo pilot. tb: exact beat of the key/tap press.
function doPulse(R,auto,tb,soft){
  const b=R.beat,od=b<R.odUntil,jb=tb??b;
  if(soft){
    if(od||jb<R.cool||R.ch<1)return;
    const o=Math.abs(jb-Math.round(jb))*SPB;if(o>PULSE[2].w*D().win)return;
  }
  if(!auto){
    if(od)return;                      // overdrive already pulses every beat
    if(jb<R.cool){                     // pressed again too soon: mashing is punished, never rewarded
      R.cool=Math.max(R.cool,jb+0.5);R.od=Math.max(0,R.od-0.05);
      if(jb>=(R.spamMsg||-9)){R.spamMsg=jb+1;SFX.empty();pop('TOO FAST','207,206,200',20,R.x+24,R.y-26)}
      return;
    }
    if(R.ch<1){SFX.empty();pop('EMPTY','197,195,190',20,R.x+24,R.y-26);R.cool=jb+0.25;return}
    R.ch-=1;
  }
  const off=Math.abs(jb-Math.round(jb))*SPB;
  const q=auto?0:PULSE.findIndex(P=>off<=P.w*D().win);
  const P=PULSE[q];R.cool=jb+(q===3?0.75:0.4);if(!auto){R.pulses++;R.lastPulseQ=q}
  // the pulse ring itself tells the judgement: PERFECT double solid, GREAT solid, GOOD dashed, MISS a short dotted fizzle
  {const vr=P.r/0.45/30*1.15;
   if(q===0){ring(R.x,R.y,P.c,vr,0.45,10);ring(R.x,R.y,P.c,vr*0.8,0.45,5,false,null,0.07);ring(R.x,R.y,P.c,vr,0.35,0,true)}
   else if(q===1){ring(R.x,R.y,P.c,vr,0.45,6);ring(R.x,R.y,P.c,vr,0.3,0,true)}
   else if(q===2)ring(R.x,R.y,P.c,vr,0.45,3,false,[10,8]);
   else ring(R.x,R.y,P.c,vr,0.3,2,false,[2,7])}
  if(q===0&&!R.demo)ripple(R.x,R.y,P.r*1.1,0.38,18);
  if(q===0&&!auto){R.perfects++;addCombo(R,5);R.od=Math.min(1,R.od+0.12)}
  if(q===0){fx.bgPunch=1;fx.flash=Math.max(fx.flash,0.12);fx.flashC='228,226,221'}
  else if(q===1){addCombo(R,2);R.od=Math.min(1,R.od+0.05)}
  if(!R.demo){if(q===3)SFX.empty();else SFX.pulse(q);if(!auto)pop(P.n,P.c,q===0?32:24,R.x+24,R.y-26);addScore(R,[100,40,10,0][q]*R.mult)}
  if(q<=2&&R.tut&&!auto)R.tutGood=(R.tutGood||0)+1;
  if(q===3){R.combo=Math.floor(R.combo/2);return}
  bossPulse(R,q,auto,P);   // off-beat: fizzles, converts nothing, halves combo
  R.chain=0;R.chainT=0.6;
  for(const e of R.ents){
    const d=Math.hypot(e.x-R.x,e.y-R.y);if(d>P.r)continue;
    if(e.k===1){convert(R,e,d/P.r*0.12);bolt(R,e)}else e.mag=1;
  }
  if(R.od>=1&&!od&&!auto){R.od=0;R.odUntil=b+8;if(!R.demo){R.odCount++;if(R.odCount>=5)achv('od5');ripple(R.x,R.y,Math.hypot(VW,viewH),0.7,160);fx.banner={t:0,a:'OVERDRIVE',b:'auto-pulse every beat · double score'};SFX.od();fx.flash=0.7;fx.flashC='236,234,228';fx.zoom=0.06}}
}
function convert(R,e,delay){if(e.k!==1)return;e.k=2;e.chain=delay;e.mag=1;R.chain++;R.converted++;R.chainT=0.6}
function onPhase(R,p){
  const m=modeOf(p),start=p*PB,prev=R.gm;
  if(!R.demo){R.phaseLog.push(R.phaseHit);if(!R.phaseHit&&prev==='runner')achv('runner');if(!R.phaseHit&&prev==='orbit')achv('orbit')}
  if(m!==R.gm){
    // portal: leftover shards turn gold (a reward), old-mode hazards are cleared
    for(const e of R.ents)if(e.k===1){e.k=2;e.mag=1}
    R.ems=[];R.obs=R.obs.filter(o=>o.b>=start);R.spokes=R.spokes.filter(s=>s.t>=start);R.pend=R.pend.filter(q=>q.t>=start);
    enterMode(R,m);fx.portal=1;
  }
  if(R.demo)return;
  R.inv=Math.max(R.inv,R.beat+1.5);
  if(m!==prev||m==='boss')fx.banner={t:0,a:MODE_INFO[m].name,b:'',compact:true};
  // a track's signature transition replaces the generic ripples on its boundaries
  const sig=R.trans&&R.trans.at===start&&cfg.fx>=1;
  if(!sig){const D=Math.hypot(VW,viewH);ripple(R.x,R.y,D,0.8,120);ripple(R.x,R.y,D,0.9,18,0.12);ripple(VW/2,viewH/2,D*0.6,0.7,8,0.25)}
  fx.flash=sig?0.3:0.75;fx.flashC='236,234,228';fx.shake=Math.max(fx.shake,14);fx.zoom=0.07;fx.glitch=Math.max(fx.glitch,0.25);
  ring(VW/2,viewH/2,'236,234,228',60,0.9,10);ring(VW/2,viewH/2,hslRgb(hueOf(p),100,65),40,1.1,14);
  if(!R.phaseHit&&p>1){const bon=1500*(p-1)*R.mult;addScore(R,bon);pop('FLAWLESS +'+fmt(bon),'219,217,211',30,R.x+20,R.y-50)}
  if(R.hp<100){R.hp=Math.min(100,R.hp+30);pop('+HARMONY','219,217,211',24,R.x+20,R.y+40)}
  R.phaseHit=false;
}
function autoSteer(R){
  // demo pilot: drift toward nearest note, flee shards
  let fx_=0,fy=0,best=null,bd=1e9;
  for(const e of R.ents){const dx=e.x-R.x,dy=e.y-R.y,d=Math.hypot(dx,dy)+1;
    if(e.k===1&&d<110){fx_-=dx/d*(110-d)*3;fy-=dy/d*(110-d)*3}
    else if(e.k!==1&&d<bd){bd=d;best=e}}
  if(best){fx_+=(best.x-R.x)*0.8;fy+=(best.y-R.y)*0.8}
  fx_+=(VW/2-R.x)*0.15;fy+=(viewH/2-R.y)*0.15;
  R.tx=clamp(R.x+fx_*0.4,30,VW-30);R.ty=clamp(R.y+fy*0.4,30,viewH-30);
}
function driftMove(R,dt){
  R.tx=clamp(R.tx,12,VW-12);R.ty=clamp(R.ty,12,viewH-12);
  const dx=R.tx-R.x,dy=R.ty-R.y,mx=1100*dt,k=Math.min(1,1-Math.exp(-dt*16));
  let mvx=dx*k,mvy=dy*k;const ml=Math.hypot(mvx,mvy);
  if(ml>mx){mvx*=mx/ml;mvy*=mx/ml}
  R.x+=mvx;R.y+=mvy;
}
function step(R,db,dt){
  const b0=R.beat,b=(R.beat+=db),fb=Math.floor(b),p=phaseOf(fb);
  R.pulse=b>=0?Math.exp(-(b-fb)*5):0;
  for(let k=Math.floor(b0)+1;k<=fb;k++){if(R.tut)tutBeat(R,k);else spawnBeat(R,k);txArm(R,k);
    if(R.demo&&k%2===0)doPulse(R,true);
    if(!R.demo&&k<R.odUntil)doPulse(R,true)}
  if(p>R.phase){R.phase=p;if(!R.tut)onPhase(R,p)}
  ghostRecord(R);
  // movement
  const ox0=R.x,oy0=R.y;
  if(moveMode(R,db)){if(R.demo)modeAuto(R)}
  else if(R.demo){autoSteer(R);driftMove(R,dt)}
  else{
    const K=input.keys,kx=(K.ArrowRight||K.KeyD?1:0)-(K.ArrowLeft||K.KeyA?1:0),ky=(K.ArrowDown||K.KeyS?1:0)-(K.ArrowUp||K.KeyW?1:0);
    if(kx||ky){const l=Math.hypot(kx,ky);R.tx=R.x+kx/l*60;R.ty=R.y+ky/l*60}
    else if(input.px!=null){R.tx=input.px+input.ox;R.ty=input.py+input.oy}
    driftMove(R,dt);
  }
  const mvx=R.x-ox0,mvy=R.y-oy0,ml=Math.hypot(mvx,mvy),dl=ml*3;
  if(ml>1.5&&Math.random()<0.7&&parts.length<1000)parts.push({x:R.x-mvx*2+(Math.random()-0.5)*6,y:R.y-mvy*2+(Math.random()-0.5)*6,vx:-mvx/dt*0.15+(Math.random()-0.5)*40,vy:-mvy/dt*0.15+(Math.random()-0.5)*40,l:0,ml:0.35,c:b<R.odUntil?'223,221,215':hslRgb((fx.hue+30)%360,100,70),s:2.5});
  if(dl>2||R.gm==='runner'||!R.trail.length)R.trail.push({x:R.x,y:R.y,t:b});
  const tl=R.gm==='runner'?1.4:0.6;while(R.trail.length&&R.trail[0].t<b-tl)R.trail.shift();
  R.ems=R.ems.filter(E=>runEmitter(R,E,b));
  // entities
  const inv=b<R.inv,od=b<R.odUntil;
  updateMode(R,b,db,inv);if(state==='over'&&!R.demo)return;
  for(const e of R.ents){
    e.age+=db;e.rot+=db*(e.k===1?4:2);
    if(e.spin){const c=Math.cos(e.spin*db),s=Math.sin(e.spin*db),vx=e.vx*c-e.vy*s;e.vy=e.vx*s+e.vy*c;e.vx=vx}
    let ddx=R.x-e.x,ddy=R.y-e.y,d=Math.hypot(ddx,ddy);
    if(e.k!==1&&(e.mag||d<MAGNET||od&&d<200)){const pull=(e.mag?900:500)*db;e.x+=ddx/(d+1)*Math.min(pull,d);e.y+=ddy/(d+1)*Math.min(pull,d);d=Math.hypot(R.x-e.x,R.y-e.y)}
    else{e.x+=e.vx*db;e.y+=e.vy*db}
    if(e.k===2&&e.chain>=0){e.chain-=dt;if(e.chain<0){
      e.chain=-1;burst(e.x,e.y,6,'220,218,213',3);if(!R.demo)SFX.conv(R.chain);
      for(const o of R.ents)if(o.k===1&&Math.abs(o.x-e.x)<72&&Math.abs(o.y-e.y)<72&&Math.hypot(o.x-e.x,o.y-e.y)<72){convert(R,o,0.07);bolt(e,o)}}}
    if(e.k===1){if(d<PR+SR&&!inv&&!R.demo){e.dead=true;hit(R);if(state==='over')return}}
    else if(d<NOTE_R){
      e.dead=true;const v=(e.k===2?25:10)*R.mult*(od?2:1);
      if(!R.demo){addScore(R,v);R.notes++;R.hp=Math.min(100,R.hp+(e.k===2?1:2));addCombo(R,1);if(R.notes%3===0)SFX.pick(R.combo)}
      burst(e.x,e.y,4,e.k===2?'220,218,213':'220,218,213',2.5);
    }
    if(e.life&&e.age>e.life)e.dead=true;
    if(e.age>1.5&&(e.x<-60||e.x>VW+90||e.y<-60||e.y>viewH+60))e.dead=true;
  }
  R.ents=R.ents.filter(e=>!e.dead);
  if(R.chainT>0){R.chainT-=dt;if(R.chainT<=0&&R.chain>=3&&!R.demo){
    const bon=R.chain*Math.min(R.chain,15)*5*R.mult;addScore(R,bon);R.bestChain=Math.max(R.bestChain,R.chain);if(R.chain>=15)achv('chain15');if(R.chain>=30)achv('chain30');addCombo(R,Math.min(20,R.chain));
    pop('CHAIN x'+R.chain+'  +'+fmt(bon),'220,218,213',R.chain>=15?38:28,R.x+24,R.y+30);
    if(R.chain>=12){ripple(R.x,R.y,320,0.5,40);fx.shake=Math.max(fx.shake,10);fx.zoom=Math.max(fx.zoom,0.03);ring(R.x,R.y,'220,218,213',40,0.7,8)}}}
  R.ch=Math.min(3,R.ch+db*0.5);
  if(!R.demo&&b>0)R.score+=2*R.mult*db;
}

// ---------- input ----------
const ACT=['Space','Enter','KeyJ','KeyK','KeyZ','KeyX'];
const MOVE=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'];
function toView(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*(cv.width/r.width)/S,y:(e.clientY-r.top)*(cv.height/r.height)/S}}
function hitBtn(pt){return pt&&buttons.find(b=>pt.x>=b.x&&pt.x<=b.x+b.w&&pt.y>=b.y&&pt.y<=b.y+b.h)}
function press(pt,evT){
  initAudio();if(AC&&AC.state==='suspended'&&!(state==='play'&&paused))AC.resume();
  if(overlay)return overlayPress(pt,evT);
  if(state==='menu'){
    const b=hitBtn(pt);
    if(!b){if(!mus.preview)startPreview();return}
    if(b.id==='mute')return toggleMute();
    if(b.id==='settings'||b.id==='progress'){SFX.ui();return openOverlay(b.id)}
    if(b.id==='rank'){SFX.ui();return openRank()}
    if(b.id==='tutorial'){SFX.ui();return startTutorial()}
    if(b.id==='diff'){SFX.ui();cfg.diff=DIFF_ORDER[(DIFF_ORDER.indexOf(cfg.diff)+1)%3];saveCfg();return}
    if(b.id==='prev')return chooseTrack(selTrack-1);
    if(b.id==='next')return chooseTrack(selTrack+1);
    if(b.id.startsWith('trk'))return chooseTrack(+b.id.slice(3));
    if(b.id.startsWith('pack')){const q=+b.id.slice(4);if(q!==packOf(selTrack))chooseTrack(TRACKS.findIndex(T=>T.pack===q));return}
    SFX.ui();return playPressed(b.id==='daily'?'daily':'free');
  }
  if(state==='over'){if(performance.now()-overAt<700)return;const b=pt?hitBtn(pt):{id:'retry'};if(!b)return;if(b.id==='menu')return toMenu();if(b.id==='retry'){SFX.ui();return startRun(run.mode)}if(b.id==='board'){SFX.ui();return openRank(run)}if(b.id==='share'){SFX.ui();shareRun(run).then(m=>{run.shareMsg=m;run.shareAt=performance.now()})}return}
  if(state==='play'){if(paused){const b=pt?hitBtn(pt):{id:'resume'};if(b&&b.id==='menu')return toMenu();if(b&&b.id==='settings'){SFX.ui();return openOverlay('settings')}if(b&&b.id==='resume')setPause(false);return}
    if(run.tut&&pt){const b=hitBtn(pt);if(b&&b.id==='skip')return tutFinish(true)}
    if(run.beat>-0.5){const tb=(clockSec(evT)-cfg.offset/1000-run.t0)/SPB;if(run.gm!=='drift'){modeAction(run);const spam=tb-(run.lastTap??-9)<0.3;run.lastTap=tb;if(spam){run.cool=Math.max(run.cool,tb+0.5)}else doPulse(run,false,tb,true)}else doPulse(run,false,tb)}}
}
function toggleMute(){muted=!muted;store.set('pulsar.mute',muted);if(out)out.gain.value=muted?0:1}
cv.addEventListener('pointerdown',e=>{
  e.preventDefault();const pt=toView(e);
  if(e.pointerType==='mouse'){input.mouse=true;input.px=pt.x;input.py=pt.y;input.ox=input.oy=0}
  else if(input.moveId==null){input.touch=true;input.moveId=e.pointerId;input.px=pt.x;input.py=pt.y;input.ox=input.oy=0;if(run&&state==='play'){input.ox=run.x-pt.x;input.oy=run.y-pt.y}}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  press(pt,e.timeStamp);
});
cv.addEventListener('pointermove',e=>{const pt=toView(e);
  if(e.pointerType==='mouse'){input.px=pt.x;input.py=pt.y;input.ox=input.oy=0;input.mouse=true}
  else if(e.pointerId===input.moveId){input.px=pt.x;input.py=pt.y}});
const endTouch=e=>{if(e.pointerId===input.moveId){input.moveId=null;input.px=null}};
cv.addEventListener('pointerup',endTouch);cv.addEventListener('pointercancel',endTouch);
cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(overlay){if(overlayKey(e))e.preventDefault();return}
  if(state==='menu'){
    if(e.code==='ArrowLeft'||e.code==='KeyA'){e.preventDefault();initAudio();return chooseTrack(selTrack-1)}
    if(e.code==='ArrowRight'){e.preventDefault();initAudio();return chooseTrack(selTrack+1)}
    if(e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();initAudio();const q=(packOf(selTrack)+(e.code==='ArrowDown'?1:PACKS.length-1))%PACKS.length;return chooseTrack(TRACKS.findIndex(T=>T.pack===q))}
    if(e.code==='KeyD'){initAudio();SFX.ui();return playPressed('daily')}
  }
  if(MOVE.includes(e.code)){input.keys[e.code]=true;e.preventDefault();return}
  if(ACT.includes(e.code)){e.preventDefault();if(e.repeat)return;
    if(state==='menu'){initAudio();SFX.ui();return playPressed('free')}
    return press(null,e.timeStamp)}
  if(e.code==='KeyM')toggleMute();
  if(e.code==='KeyR'&&state==='play'&&!paused&&!run.tut)startRun(run.mode);
  if(e.code==='KeyP'&&state==='play')setPause(!paused);
  if(e.code==='Escape'){
    if(state==='play'&&!paused)setPause(true);
    else if(state==='play'&&paused)toMenu();
    else if(state==='menu'&&overlay)closeOverlay();
    else if(state==='over')toMenu();
  }
});
addEventListener('keyup',e=>{input.keys[e.code]=false});
addEventListener('blur',()=>{input.keys={};setPause(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});

// ---------- update ----------
let last=performance.now();
function update(dt){
  updatePost(dt);postQuality(dt);updateToasts(dt);if(state==='play'&&run&&run.tut&&!paused)tutUpdate(run,dt);fx.shake*=Math.exp(-dt*8);fx.flash=Math.max(0,fx.flash-dt*2.2);fx.glitch=Math.max(0,fx.glitch-dt);
  fx.zoom*=Math.exp(-dt*6);fx.portal=Math.max(0,fx.portal-dt*1.4);fx.bgPunch=(fx.bgPunch||0)*Math.exp(-dt*8);fx.hurt=Math.max(0,fx.hurt-dt*1.5);
  if(fx.banner){fx.banner.t+=dt;if(fx.banner.t>2.4)fx.banner=null}
  let R=run;
  const adv=(R,nb)=>{let db=nb-R.beat;if(db<=0)return;if(db>0.5){R.beat=nb-0.5;db=0.5}const n=Math.ceil(db/0.05);for(let i=0;i<n;i++){step(R,db/n,dt/n);if(!R.demo&&state!=='play')break}};
  if(state==='menu'){
    R=demo;adv(demo,((demo.audio?clockSec():performance.now()/1000)-demo.t0)/SPB);
    if(demo.phase>=4){const t0=demo.t0+PB*4*SPB,au=demo.audio;demo=newRun('free',true);demo.t0=t0;demo.audio=au}
  }
  else if(state==='play'&&!paused)adv(run,(clockSec()-run.t0)/SPB);
  readSpectrum(R?R.pulse:0,dt);
  if(R){
    const od=R.beat<R.odUntil;let dh=(od?(R.beat*40)%360:hueOf(R.phase))-fx.hue;dh=((dh+540)%360)-180;fx.hue=(fx.hue+dh*Math.min(1,dt*3)+360)%360;
    R.disp+=(R.score-R.disp)*Math.min(1,dt*10);R.bump*=Math.exp(-dt*7);
    updateStars(dt,R);
  }
  for(const p of parts){p.l+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.95;p.vy*=0.95}
  parts=parts.filter(p=>p.l<p.ml);
  for(const r of rings){r.l+=dt;if(r.l>0)r.r+=r.vr*dt}rings=rings.filter(r=>r.l<r.ml);
  for(const p of pops)p.l+=dt;pops=pops.filter(p=>p.l<p.ml);
  for(const b of bolts)b.l+=dt;bolts=bolts.filter(b=>b.l<b.ml);
}
