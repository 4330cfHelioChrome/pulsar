// Pulsar - game modes: DRIFT (free movement), RUNNER (gravity-flip lane), ORBIT (circle, reverse on tap)
'use strict';
const MODES=['drift','runner','orbit'];
// every 6th phase (6, 12, ...) is the CORE boss; otherwise DRIFT -> RUNNER -> ORBIT
const modeOf=p=>p%6===5?'boss':MODES[p%MODES.length];
const MODE_INFO={
  drift:{name:'DRIFT',hint:'move freely · pulse on the beat',col:INK,no:'01'},
  runner:{name:'RUNNER',hint:'flip gravity on the beat each spike reaches you',col:INK,no:'02'},
  boss:{name:'CORE',hint:'pulse close to the core to break it',col:INK,no:'!!'},
  orbit:{name:'ORBIT',hint:'reverse before the laser fires · ride into the marked gap',col:INK,no:'03'}
};
// ---------- geometry ----------
function rails(){const H=Math.min(viewH*0.62,440),cy=viewH/2;return{top:cy-H/2,bot:cy+H/2,cy,H}}
const runX=()=>VW*0.26;
const runSpd=()=>320*SPD;                       // px per beat
const railY=side=>{const r=rails();return side<0?r.top+14:r.bot-14};
function orbitGeo(){return{cx:VW/2,cy:viewH/2,r:Math.min(VW,viewH)*0.3}}
const orbW=()=>Math.PI/2*SPD;                   // rad per beat
const angDiff=(a,b)=>Math.abs(((a-b)%TAU+TAU+Math.PI)%TAU-Math.PI);
function entRaw(R,x,y,vx,vy,k,life){if(R.ents.length<560)R.ents.push({x,y,vx,vy,k,spin:0,age:0,rot:Math.random()*TAU,chain:-1,life})}

// ---------- switching ----------
function enterMode(R,m){
  R.gm=m;R.morph=1;R.mx0=R.x;R.my0=R.y;
  if(m==='runner'){R.grav=R.y<viewH/2?-1:1;R.ry=R.y}
  if(m==='orbit'){const o=orbitGeo();R.ang=Math.atan2(R.y-o.cy,R.x-o.cx);R.odir=1}
  if(m==='drift'){R.tx=R.x;R.ty=R.y}
  if(m==='boss')bossEnter(R);
}
function modeAction(R){
  if(R.gm==='runner'){R.grav*=-1;burst(R.x,R.y,8,MODE_INFO.runner.col,3)}
  else if(R.gm==='orbit'){R.odir*=-1;burst(R.x,R.y,8,MODE_INFO.orbit.col,3)}
}
// returns true when the mode positioned the ship (non-drift modes)
function moveMode(R,db){
  let px,py;
  if(R.gm==='runner'){R.ry+=(railY(R.grav)-R.ry)*Math.min(1,db*10);px=runX();py=R.ry}
  else if(R.gm==='orbit'){const o=orbitGeo();R.ang+=R.odir*orbW()*db;px=o.cx+Math.cos(R.ang)*o.r;py=o.cy+Math.sin(R.ang)*o.r}
  else return false;
  R.morph=Math.max(0,R.morph-db*2);const m=R.morph*R.morph;
  R.x=lerp(px,R.mx0,m);R.y=lerp(py,R.my0,m);
  return true;
}

// ---------- generation (driven by the track's kick and snare patterns) ----------
// RUNNER: obstacles follow rhythm patterns, one bar at a time. Sides alternate, so every obstacle is
// exactly one gravity flip, and that flip lands on the beat. Bars repeat in A A B A phrases you can learn.
const RUN_RHY=[
  [[0,2],[1,3],[0,2,3],[0,1,2],[0,3],[0,1,2,3]],                                   // first RUNNER phase
  [[0,1,2,3],[0,1.5,3],[0,0.5,2,3],[0,1,2,2.5],[0,1.5,2,3.5],[0,2,2.5,3],[0,1,1.5,3]], // second
  [[0,0.5,1,2,3],[0,0.75,1.5,2,3],[0,1,1.5,2,2.5,3],[0,0.5,1,1.5,2,3],[0,1.5,3,3.5],[0,0.5,1.5,2,2.5,3.5]] // later
];
const runGrace=()=>clamp(0.17/SPB,0.25,0.5); // how late (beats) a flip may land and still clear the obstacle (~170 ms)
const runGap=()=>Math.max(0.5,0.25/SPB);       // shortest gap between obstacles (beats, at least 250 ms): fast tracks drop half-beat runs
function genRunner(R,k){
  if(k%4)return;
  const p=phaseOf(k),ib=k%PB;if(ib<4||ib>=28)return;
  const r=R.rng,tier=RUN_RHY[clamp(Math.floor((p-1)/3)+D().tier,0,2)],ph=Math.floor(k/16);
  if(!R.rPh||R.rPh.id!==ph){const A=tier[Math.floor(r()*tier.length)];let B=tier[Math.floor(r()*tier.length)];if(B===A)B=tier[(tier.indexOf(A)+1)%tier.length];R.rPh={id:ph,A,B}}
  const bar=(k>>2)%4,pat=bar===2?R.rPh.B:R.rPh.A;
  for(const off of pat){
    const t=k+off;if(t-R.lastSpike<runGap()-1e-6)continue;
    // a long gap before it allows a tall pillar; quick runs stay spikes
    const gap=t-R.lastSpike,side=-R.lastSide;R.lastSide=side;R.lastSpike=t;
    R.obs.push({type:gap>=1.5&&r()<0.4?'pillar':'spike',b:t,side,done:false});
  }
  // notes ride the rail the player sits on between flips (opposite the last obstacle)
  for(let h=0;h<8;h++){
    const t=k+h*0.5;if(R.obs.some(o=>Math.abs(o.b-t)<0.3))continue;
    const prev=R.obs.filter(o=>o.b<t).pop(),side=prev?-prev.side:R.lastSide;
    R.pend.push({t,mode:'runner',k:r()<0.06?2:0,side,mul:1});
  }
}
// ORBIT: lasers aim exactly where you will be and fire on fixed beats (reverse before they fire);
// rings leave the core on a fixed beat, and their gap is marked on the orbit before they arrive.
function genOrbit(R,k){
  const p=phaseOf(k),ib=k%PB;if(ib<4||ib>=27)return;
  const r=R.rng,w=orbW(),c=ib%8;
  // lasers fire on beats 0 and 2 of each 8-beat cycle (only beat 0 in the first ORBIT phase); never near a ring
  const hard=D().id==='hard',easy=D().id==='easy';
  if(c===0||(c===2&&(p>=5||hard)&&!easy)){
    const a=R.ang+R.odir*w*(k-R.beat);
    R.spokes.push({t:k,a,born:R.beat,done:false,fire:-9});
    if((p>=8||hard&&p>=5)&&!easy)R.spokes.push({t:k,a:a+Math.PI,born:R.beat,done:false,fire:-9});
  }
  if(k%2===0){const a0=R.ang+R.odir*w*(k-1-R.beat)+(r()<0.5?1:-1)*(0.6+r()*0.6);for(let i=0;i<5;i++)R.pend.push({t:k-1,mode:'orbit',k:i===2&&r()<0.25?2:0,ang:a0+i*0.13})}
}
// rings leave the core on beat 4 of each 8-beat cycle and cross the orbit 2 beats later
function spawnOrbitNow(R,b){
  const p=phaseOf(b),ib=b%PB;if(ib<4||ib>=27)return;
  if(ib%8!==4)return;
  const o=orbitGeo(),n=30,w=orbW();
  // gap: where you'll be if you keep going, or (later phases, every other ring) where you'll be if you
  // reverse exactly one beat from now, i.e. right where you are now
  const flip=p>=5&&(ib>>3)%2===1,ga=flip?R.ang:R.ang+R.odir*w*2,hw=flip?4:3;
  const gap=((Math.round(ga/TAU*n)%n)+n)%n,vr=o.r/2;
  for(let i=0;i<n;i++){const a=i/n*TAU,d=Math.min(Math.abs(i-gap),n-Math.abs(i-gap));entRaw(R,o.cx,o.cy,Math.cos(a)*vr,Math.sin(a)*vr,d<=hw?0:1,4)}
  R.gaps=(R.gaps||[]).filter(q=>q.t>b);R.gaps.push({a:gap/n*TAU,w:(hw+0.5)/n*TAU,t:b+2,born:b,flip});
  ring(o.cx,o.cy,'195,193,188',10,0.4,4);
}

// ---------- per-step update: pending spawns, obstacle checks ----------
function updateMode(R,b,db,inv){
  // trail scrolls with the runner world so the path reads like a line on a score
  if(R.gm==='runner'){const s=runSpd()*db;for(const q of R.trail)q.x-=s}
  // spawn pending items once they are near enough to be seen
  if(R.pend.length){
    const keep=[];
    for(const q of R.pend){
      if(q.mode!==R.gm||phaseOf(Math.floor(q.t))!==R.phase){if(q.t>=b)keep.push(q);continue}
      if(q.mode==='runner'){
        const spd=runSpd()*q.mul,x=runX()+(q.t-b)*spd;
        if(x<VW+80){if(q.t>b-0.5)entRaw(R,x,railY(q.side),-spd,0,q.k)}else keep.push(q);
      }else if(q.mode==='orbit'){
        if(b>=q.t){const o=orbitGeo();entRaw(R,o.cx+Math.cos(q.ang)*o.r,o.cy+Math.sin(q.ang)*o.r,0,0,q.k,4)}else keep.push(q);
      }
    }
    R.pend=keep;
  }
  if(R.gm==='boss')bossUpdate(R,b,db,inv);
  if(R.gm==='runner'){
    const r=rails();
    // in danger: on that rail (or inside a pillar's reach), or heading toward it and past the middle
    const danger=o=>{const dr=o.side<0?R.y-r.top:r.bot-R.y;return dr<48||(o.type==='pillar'&&dr<r.H*0.42+16)||(R.grav===o.side&&dr<r.H*0.5)};
    for(const o of R.obs){
      if(o.done)continue;
      // a hit needs danger both when the obstacle reaches the ship and at the end of the late window:
      // a late flip that leaves in time is safe, and so is flipping toward its rail right after it passed
      if(o.a0===undefined){if(o.b>b)continue;o.a0=danger(o)}
      if(o.b+runGrace()>b)continue;o.done=true;
      const on=o.a0&&danger(o);
      if(on){o.broke=true;if(!inv&&!R.demo){hit(R);if(state==='over')return}}
      else if(!R.demo){R.dodges++;addCombo(R,1);addScore(R,20*R.mult)}
    }
    R.obs=R.obs.filter(o=>o.b>b-2);
  }
  if(R.gm==='orbit'){
    for(const s of R.spokes){
      if(s.done||s.t>b)continue;s.done=true;s.fire=b;
      const d=angDiff(R.ang,s.a);
      if(d<0.2&&R.morph<0.3){if(!inv&&!R.demo){hit(R);if(state==='over')return}}
      else if(!R.demo&&(R.spokeOk=(R.spokeOk||0)+1)&&d<0.9){R.dodges++;addCombo(R,2);addScore(R,40*R.mult);if(d<0.45)pop('NEAR','214,212,206',20,R.x+20,R.y-20)}
    }
    R.spokes=R.spokes.filter(s=>s.t>b-1);
  }
}
// demo pilot for the two tap modes
function modeAuto(R){
  if(R.beat<(R.aiCool||-9))return;
  if(R.gm==='runner'){
    const n=R.obs.find(o=>!o.done&&o.b>R.beat-0.05&&o.b<R.beat+0.08);
    if(n&&R.grav===n.side){modeAction(R);R.aiCool=R.beat+0.2}
  }else if(R.gm==='orbit'){
    const n=R.spokes.find(s=>!s.done&&s.t>R.beat&&s.t<R.beat+0.8);
    if(n&&angDiff(R.ang+R.odir*orbW()*(n.t-R.beat),n.a)<0.35){modeAction(R);R.aiCool=R.beat+0.3}
  }
}

// ---------- drawing (SIGNAL theme: solid ink = danger, outline = safe, hatching = warning) ----------
function drawMode(R){
  if(R.gm==='runner')drawRunner(R);else if(R.gm==='orbit')drawOrbit(R);else if(R.gm==='boss')drawBoss(R);
  if(fx.portal>0.01){
    const k=1-fx.portal;g.lineWidth=1.5;
    for(let i=0;i<3;i++){g.strokeStyle=ink(fx.portal*(0.9-i*0.25));const s=40+k*VW*(1-i*0.2);g.strokeRect(R.x-s/2,R.y-s/2,s,s)}
  }
}
function drawRunner(R){
  const r=rails(),b=R.beat,spd=runSpd(),X0=runX(),p=R.pulse,fade=1-R.morph;
  g.globalAlpha=fade;
  // outside the lane: hatched walls
  g.fillStyle=paper(0.85);g.fillRect(0,-50,VW,r.top+50);g.fillRect(0,r.bot,VW,viewH-r.bot+50);
  g.fillStyle=hatch(0.07,9);g.fillRect(0,-50,VW,r.top+50);g.fillRect(0,r.bot,VW,viewH-r.bot+50);
  // beat grid like a score: bar lines numbered, beats as hairlines, eighths as ticks
  const first=Math.floor(b-X0/spd),last=Math.ceil(b+(VW-X0)/spd);
  for(let i=first;i<=last;i++){const x=X0+(i-b)*spd,bar=i%4===0;
    vline(x,r.top,r.bot,bar?0.16:0.06);
    g.fillStyle=ink(0.35);g.fillRect(x+spd/2,r.top,1,6);g.fillRect(x+spd/2,r.bot-6,1,6);
    if(bar){g.font=FM(10);g.textAlign='left';g.textBaseline='top';g.fillStyle=ink(0.35);g.fillText(String((Math.floor(i/4)%100+100)%100).padStart(2,'0'),x+4,r.bot+8)}}
  // rails
  for(const y of [r.top,r.bot]){g.fillStyle=ink(0.9);g.fillRect(0,y-1,VW,2);g.fillStyle=ink(0.12+p*0.2);g.fillRect(0,y-4,VW,1);g.fillRect(0,y+3,VW,1)}
  // spectrum as a strip of ticks outside the rails, scrolling with the world
  const cw=8,off=((b*spd)%cw+cw)%cw;
  for(let i=0,x=-off;x<VW;i++,x+=cw){const idx=Math.floor(b*spd/cw)+i,v=freq[2+((idx%60)+60)%60]/255,h=3+v*v*60;
    g.fillStyle=ink(0.1+v*0.35);g.fillRect(x,r.top-10-h,1.5,h);g.fillRect(x,r.bot+22,1.5,h)}
  // judgement line at the ship
  g.fillStyle=ink(0.25);for(let y=r.top;y<r.bot;y+=8)g.fillRect(X0,y,1,4);
  // obstacles: solid ink; the one you must flip for next gets a beat marker on the judgement line
  const next=R.obs.find(o=>!o.done&&o.b>b-0.1);
  for(const o of R.obs){
    const x=X0+(o.b-b)*spd;if(x<-40||x>VW+40)continue;
    const near=clamp(1-(x-X0)/(VW*0.6),0,1),hgt=16+near*20+p*5,y=o.side<0?r.top:r.bot,dir=o.side<0?1:-1;
    g.fillStyle=ink(o.broke?0.35:1);g.beginPath();
    if(o.type==='pillar'){const ph=(r.H*0.42)*(0.4+0.6*near),y2=y+dir*ph,top=Math.min(y,y2);
      g.rect(x-11,top,22,ph);g.fill();g.fillStyle=paper();g.fillRect(x-7,top+(dir>0?0:4),14,ph-4);g.fillStyle=hatch(0.9,5);g.fillRect(x-7,top+(dir>0?0:4),14,ph-4);g.fillStyle=ink();g.fillRect(x-11,y2-(dir>0?3:0),22,3);continue}
    for(let i=-1;i<=1;i++){const cx=x+i*13,hh=i===0?hgt:hgt*0.65;g.moveTo(cx-6.5,y);g.lineTo(cx,y+dir*hh);g.lineTo(cx+6.5,y)}
    g.fill();
    if(o===next){const k=clamp(1-(o.b-b),0,1);g.strokeStyle=ink(0.3+0.6*k);g.lineWidth=1.5;const yy=o.side<0?r.top+18:r.bot-18;g.strokeRect(X0-10+0.5,yy-10+0.5,20,20);
      g.fillStyle=ink(k);g.fillRect(X0-10,yy-10,20*k,2)}
  }
  g.globalAlpha=1;
}
function drawOrbit(R){
  const o=orbitGeo(),b=R.beat,p=R.pulse,fade=1-R.morph;
  g.globalAlpha=fade;
  // core: ink disc inside a ring of spectrum ticks
  const cr=22+p*8+fft.bass*12;
  for(let i=0;i<64;i++){const v=freq[2+i]/255,a=i/64*TAU+b*0.1,l=cr+8+v*v*50;g.strokeStyle=ink(0.2+v*0.6);g.lineWidth=1.25;
    g.beginPath();g.moveTo(o.cx+Math.cos(a)*(cr+5),o.cy+Math.sin(a)*(cr+5));g.lineTo(o.cx+Math.cos(a)*l,o.cy+Math.sin(a)*l);g.stroke()}
  g.fillStyle=ink();g.beginPath();g.arc(o.cx,o.cy,cr*0.5,0,TAU);g.fill();
  g.strokeStyle=ink(0.5);g.lineWidth=1;g.beginPath();g.arc(o.cx,o.cy,cr*0.5+5,0,TAU);g.stroke();
  // the orbit: double hairline, beat ticks every quarter, a bright tick sweeping once per bar
  g.strokeStyle=ink(0.85);g.lineWidth=1.5;g.beginPath();g.arc(o.cx,o.cy,o.r,0,TAU);g.stroke();
  g.strokeStyle=ink(0.12+p*0.25);g.lineWidth=1;g.beginPath();g.arc(o.cx,o.cy,o.r+6,0,TAU);g.stroke();g.beginPath();g.arc(o.cx,o.cy,o.r-6,0,TAU);g.stroke();
  for(let i=0;i<32;i++){const a=i/32*TAU,l=i%8===0?12:5,c=Math.cos(a),s=Math.sin(a);g.strokeStyle=ink(i%8===0?0.6:0.25);g.beginPath();g.moveTo(o.cx+c*(o.r+8),o.cy+s*(o.r+8));g.lineTo(o.cx+c*(o.r+8+l),o.cy+s*(o.r+8+l));g.stroke()}
  for(let i=0;i<4;i++){const a=i*Math.PI/2+b*Math.PI/2;g.fillStyle=ink(0.8);g.fillRect(o.cx+Math.cos(a)*o.r-2,o.cy+Math.sin(a)*o.r-2,4,4)}
  // ring gap marker: an outlined bracket on the orbit where the next ring's opening will cross
  for(const q of R.gaps||[]){
    if(q.t<b-0.3)continue;const k=clamp((b-q.born)/(q.t-q.born),0,1),f=q.t<b?1-(b-q.t)/0.3:1;
    for(const rr of [o.r-12,o.r+12]){g.strokeStyle=ink((0.4+0.6*k)*f);g.lineWidth=2;g.beginPath();g.arc(o.cx,o.cy,rr,q.a-q.w,q.a+q.w);g.stroke()}
    for(const e of [q.a-q.w,q.a+q.w]){const c=Math.cos(e),s=Math.sin(e);g.beginPath();g.moveTo(o.cx+c*(o.r-12),o.cy+s*(o.r-12));g.lineTo(o.cx+c*(o.r+12),o.cy+s*(o.r+12));g.stroke()}
    if(q.flip&&k<1){const mx=o.cx+Math.cos(q.a)*(o.r+36),my=o.cy+Math.sin(q.a)*(o.r+36);centerText('⟲',mx,my,22,ink(0.6+0.4*Math.sin(b*TAU)),s=>FM(s,500))}
  }
  // spokes: hatched lane + countdown while aiming, then a solid ink laser on the beat
  for(const s of R.spokes){
    const ca=Math.cos(s.a),sa=Math.sin(s.a);
    if(!s.done){
      const k=clamp((b-s.born)/(s.t-s.born),0,1),px=o.cx+ca*o.r,py=o.cy+sa*o.r;
      g.save();g.translate(o.cx,o.cy);g.rotate(s.a);g.fillStyle=hatch(0.25+0.5*k,6);g.fillRect(cr+10,-7,o.r+70-cr,14);g.strokeStyle=ink(0.3+0.5*k);g.lineWidth=1;g.strokeRect(cr+10.5,-7.5,o.r+70-cr,15);g.restore();
      g.strokeStyle=ink(0.4+0.6*k);g.lineWidth=2;g.beginPath();g.arc(px,py,16,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();
    }else{
      const f=1-(b-s.fire)/0.3;if(f<=0)continue;
      g.save();g.translate(o.cx,o.cy);g.rotate(s.a);g.fillStyle=ink(f);g.fillRect(cr,-5*f-1,VW,10*f+2);g.restore();
    }
  }
  g.globalAlpha=1;
}
