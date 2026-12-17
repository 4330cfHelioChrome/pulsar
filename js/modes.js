// Pulsar - game modes: DRIFT (free movement), RUNNER (gravity-flip lane), ORBIT (circle, reverse on tap)
'use strict';
const MODES=['drift','runner','orbit'];
const modeOf=p=>MODES[p%MODES.length];
const MODE_INFO={
  drift:{name:'DRIFT',hint:'move freely · pulse on the beat',col:'120,220,255'},
  runner:{name:'RUNNER',hint:'flip gravity on the beat each spike reaches you',col:'255,170,80'},
  orbit:{name:'ORBIT',hint:'reverse before the laser fires · ride into the blue gap',col:'200,130,255'}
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
const runGrace=()=>clamp(0.09/SPB,0.12,0.3); // how late (beats) a flip may land and still clear the obstacle
function genRunner(R,k){
  if(k%4)return;
  const p=phaseOf(k),ib=k%PB;if(ib<4||ib>=28)return;
  const r=R.rng,tier=RUN_RHY[Math.min(2,Math.floor((p-1)/3))],ph=Math.floor(k/16);
  if(!R.rPh||R.rPh.id!==ph){const A=tier[Math.floor(r()*tier.length)];let B=tier[Math.floor(r()*tier.length)];if(B===A)B=tier[(tier.indexOf(A)+1)%tier.length];R.rPh={id:ph,A,B}}
  const bar=(k>>2)%4,pat=bar===2?R.rPh.B:R.rPh.A;
  for(const off of pat){
    const t=k+off;if(t-R.lastSpike<0.5)continue;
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
  if(c===0||(c===2&&p>=5)){
    const a=R.ang+R.odir*w*(k-R.beat);
    R.spokes.push({t:k,a,born:R.beat,done:false,fire:-9});
    if(p>=8)R.spokes.push({t:k,a:a+Math.PI,born:R.beat,done:false,fire:-9});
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
  ring(o.cx,o.cy,'255,90,130',10,0.4,4);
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
  if(R.gm==='runner'){
    const r=rails();
    for(const o of R.obs){
      if(o.done||o.b+runGrace()>b)continue;o.done=true;
      // standing on that rail, or flipping toward it, counts (mid-air is not a safe spot)
      const on=(o.side<0?R.y<r.top+48:R.y>r.bot-48)||(R.grav===o.side&&Math.abs(R.y-r.cy)<r.H/2-48)||(o.type==='pillar'&&(o.side<0?R.y<r.top+r.H*0.42+16:R.y>r.bot-r.H*0.42-16));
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
      else if(!R.demo&&d<0.9){R.dodges++;addCombo(R,2);addScore(R,40*R.mult);if(d<0.45)pop('NEAR','220,170,255',20,R.x+20,R.y-20)}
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

// ---------- drawing ----------
function drawMode(R){
  if(R.gm==='runner')drawRunner(R);else if(R.gm==='orbit')drawOrbit(R);
  if(fx.portal>0.01){
    const k=1-fx.portal,c=MODE_INFO[R.gm].col;g.globalCompositeOperation='lighter';
    for(let i=0;i<3;i++){g.strokeStyle=`rgba(${c},${fx.portal*(0.8-i*0.2)})`;g.lineWidth=10-i*3;poly(R.x,R.y,40+k*(VW*0.9)*(1-i*0.2),6,k*3+i)}
    g.globalCompositeOperation='source-over';
  }
}
function drawRunner(R){
  const r=rails(),b=R.beat,spd=runSpd(),X0=runX(),H=fx.hue,p=R.pulse,fade=1-R.morph;
  g.globalAlpha=fade;
  g.fillStyle=hsl(H,55,5,0.75);g.fillRect(0,-50,VW,r.top+50);g.fillRect(0,r.bot,VW,viewH-r.bot+50);
  // beat grid: every beat a line, every bar a brighter one (the lane reads like sheet music)
  g.globalCompositeOperation='lighter';
  const first=Math.floor(b-X0/spd),last=Math.ceil(b+(VW-X0)/spd);
  for(let i=first;i<=last;i++){const x=X0+(i-b)*spd,bar=i%4===0;g.fillStyle=hsl(H,100,70,bar?0.18:0.07);g.fillRect(x-(bar?1.5:0.5),r.top,bar?3:1,r.H)}
  for(const y of [r.top,r.bot]){
    g.strokeStyle=hsl(H,100,55,0.25+p*0.2);g.lineWidth=12+p*6;g.beginPath();g.moveTo(0,y);g.lineTo(VW,y);g.stroke();
    g.strokeStyle=hsl(H,100,92);g.lineWidth=2.5;g.beginPath();g.moveTo(0,y);g.lineTo(VW,y);g.stroke();
  }
  // stage decor: spectrum columns outside the lane, scrolling with the world
  const cw=40,off=((b*spd)%cw+cw)%cw;
  for(let i=0,x=-off;x<VW;i++,x+=cw){const idx=Math.floor(b*spd/cw)+i,v=freq[2+((idx%40)+40)%40*2]/255,h=8+v*v*90;
    g.fillStyle=hsl((H+idx*7%60+360)%360,100,60,0.16+v*0.3);g.fillRect(x+4,r.top-h-6,cw-8,h);g.fillRect(x+4,r.bot+6,cw-8,h)}
  // judgement line at the ship
  g.strokeStyle='rgba(255,255,255,0.12)';g.lineWidth=2;g.setLineDash([6,8]);g.beginPath();g.moveTo(X0,r.top);g.lineTo(X0,r.bot);g.stroke();g.setLineDash([]);
  // spikes grow out of the rail as they approach
  for(const o of R.obs){
    const x=X0+(o.b-b)*spd;if(x<-40||x>VW+40)continue;
    const near=clamp(1-(x-X0)/(VW*0.6),0,1),hgt=18+near*22+p*6,y=o.side<0?r.top:r.bot,dir=o.side<0?1:-1;
    const col=o.broke?'255,80,110':'255,110,160';
    g.drawImage(glowSprite(col),x-50,y-50,100,100);
    g.fillStyle=`rgba(${col},0.9)`;g.beginPath();
    if(o.type==='pillar'){const ph=(r.H*0.42)*(0.4+0.6*near),y2=y+dir*ph;g.rect(x-10,Math.min(y,y2),20,ph);g.fill();
      g.fillStyle='rgba(255,230,240,0.9)';g.fillRect(x-10,y2-(dir>0?3:0),20,3);g.drawImage(glowSprite(col),x-40,y2-40,80,80);continue}
    for(let i=-1;i<=1;i++){const cx=x+i*14,hh=i===0?hgt:hgt*0.7;g.moveTo(cx-7,y);g.lineTo(cx,y+dir*hh);g.lineTo(cx+7,y)}
    g.fill();
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
}
function drawOrbit(R){
  const o=orbitGeo(),b=R.beat,p=R.pulse,H=fx.hue,fade=1-R.morph;
  g.globalAlpha=fade;g.globalCompositeOperation='lighter';
  // core with a live spectrum crown
  const cr=26+p*10+fft.bass*14;g.drawImage(softSprite(MODE_INFO.orbit.col),o.cx-cr*4,o.cy-cr*4,cr*8,cr*8);
  for(let i=0;i<48;i++){const v=freq[2+i*2]/255,a=i/48*TAU+b*0.2,l=cr+6+v*v*60;g.strokeStyle=hsl((H+i*5)%360,100,65,0.35+v*0.5);g.lineWidth=2.5;
    g.beginPath();g.moveTo(o.cx+Math.cos(a)*(cr+4),o.cy+Math.sin(a)*(cr+4));g.lineTo(o.cx+Math.cos(a)*l,o.cy+Math.sin(a)*l);g.stroke()}
  g.fillStyle='#fff';g.beginPath();g.arc(o.cx,o.cy,cr*0.45,0,TAU);g.fill();
  // the orbit itself, with four beat ticks that sweep once per bar
  g.strokeStyle=hsl(H,100,60,0.25+p*0.25);g.lineWidth=12;g.beginPath();g.arc(o.cx,o.cy,o.r,0,TAU);g.stroke();
  g.strokeStyle=hsl(H,100,90,0.9);g.lineWidth=2;g.beginPath();g.arc(o.cx,o.cy,o.r,0,TAU);g.stroke();
  for(let i=0;i<4;i++){const a=i*Math.PI/2+b*Math.PI/2;g.fillStyle=hsl(H,100,85,0.7);g.beginPath();g.arc(o.cx+Math.cos(a)*o.r,o.cy+Math.sin(a)*o.r,4,0,TAU);g.fill()}
  // ring gap marker: a green arc on the orbit where the next ring's opening will cross
  for(const q of R.gaps||[]){
    if(q.t<b-0.3)continue;const k=clamp((b-q.born)/(q.t-q.born),0,1),f=q.t<b?1-(b-q.t)/0.3:1;
    g.strokeStyle=`rgba(120,230,255,${(0.3+0.5*k)*f})`;g.lineWidth=14;g.beginPath();g.arc(o.cx,o.cy,o.r,q.a-q.w,q.a+q.w);g.stroke();
    g.strokeStyle=`rgba(235,250,255,${0.95*f})`;g.lineWidth=3;g.beginPath();g.arc(o.cx,o.cy,o.r,q.a-q.w,q.a+q.w);g.stroke();
    if(q.flip&&k<1){const mx=o.cx+Math.cos(q.a)*(o.r+30),my=o.cy+Math.sin(q.a)*(o.r+30);g.globalCompositeOperation='source-over';centerText('⟲',mx,my,22,`rgba(200,240,255,${0.6+0.4*Math.sin(b*TAU)})`,s=>FU(s,700));g.globalCompositeOperation='lighter'}
  }
  // spokes: telegraph on the ring, then a radial laser on the beat
  for(const s of R.spokes){
    const ca=Math.cos(s.a),sa=Math.sin(s.a);
    if(!s.done){
      const k=clamp((b-s.born)/(s.t-s.born),0,1),px=o.cx+ca*o.r,py=o.cy+sa*o.r;
      g.strokeStyle=`rgba(255,80,130,${0.15+0.5*k})`;g.lineWidth=2+k*4;g.setLineDash([8,10]);
      g.beginPath();g.moveTo(o.cx+ca*(cr+10),o.cy+sa*(cr+10));g.lineTo(o.cx+ca*(o.r+80),o.cy+sa*(o.r+80));g.stroke();g.setLineDash([]);
      g.strokeStyle=`rgba(255,255,255,${0.3+0.6*k})`;g.lineWidth=3;g.beginPath();g.arc(px,py,16,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();
      g.strokeStyle=`rgba(255,80,130,${0.6*k})`;g.lineWidth=2;g.beginPath();g.arc(o.cx,o.cy,o.r,s.a-0.2,s.a+0.2);g.lineWidth=8;g.stroke();
    }else{
      const f=1-(b-s.fire)/0.3;if(f<=0)continue;
      for(const [w,c] of [[22,`rgba(255,60,110,${0.35*f})`],[8,`rgba(255,120,160,${0.8*f})`],[2.5,`rgba(255,255,255,${f})`]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(o.cx+ca*cr,o.cy+sa*cr);g.lineTo(o.cx+ca*VW,o.cy+sa*VW);g.stroke()}
    }
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
}
