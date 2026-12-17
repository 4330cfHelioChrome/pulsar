// Pulsar - background, world, player and effects drawing (SIGNAL monochrome theme)
'use strict';
// ---------- sprites ----------
const spr={};
function sprite(key,size,draw){
  if(spr[key])return spr[key];
  const c=document.createElement('canvas');c.width=c.height=size*2;const x=c.getContext('2d');x.translate(size,size);draw(x,size);return spr[key]=c;
}
function glowSprite(rgb=INK){return sprite('g'+rgb,64,(x,s)=>{const gr=x.createRadialGradient(0,0,0,0,0,s);gr.addColorStop(0,`rgba(${rgb},0.55)`);gr.addColorStop(0.2,`rgba(${rgb},0.16)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(-s,-s,s*2,s*2)})}
function softSprite(rgb=INK){return sprite('s'+rgb,128,(x,s)=>{const gr=x.createRadialGradient(0,0,0,0,0,s);gr.addColorStop(0,`rgba(${rgb},0.22)`);gr.addColorStop(0.5,`rgba(${rgb},0.06)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(-s,-s,s*2,s*2)})}

// ---------- vignette, rebuilt on resize ----------
let vign=null;
function buildOverlays(){
  vign=document.createElement('canvas');vign.width=vign.height=256;const v=vign.getContext('2d');
  const gr=v.createRadialGradient(128,128,50,128,128,182);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,0.85)');v.fillStyle=gr;v.fillRect(0,0,256,256);
}

// ---------- starfield: dust specks flying at the camera (streaks in overdrive) ----------
const stars=Array.from({length:140},()=>({x:(Math.random()-0.5)*2,y:(Math.random()-0.5)*2,z:Math.random()*1+0.05,pz:0}));
let starSpeed=0.12;
function updateStars(dt,R){
  const target=(R.beat<R.odUntil?1.6:0.1+fft.bass*0.3)+(fx.zoom*6);
  starSpeed=lerp(starSpeed,target,Math.min(1,dt*3));
  for(const s of stars){s.pz=s.z;s.z-=starSpeed*dt;if(s.z<0.04){s.x=(Math.random()-0.5)*2;s.y=(Math.random()-0.5)*2;s.z=1.05;s.pz=s.z}}
}
function drawStars(){
  const cx=VW/2,cy=viewH/2,f=Math.max(VW,viewH)*0.5;g.lineCap='butt';
  for(const s of stars){
    const x=cx+s.x/s.z*f,y=cy+s.y/s.z*f,px=cx+s.x/s.pz*f,py=cy+s.y/s.pz*f,a=clamp((1.05-s.z)*0.7,0,0.7);
    g.strokeStyle=ink(a);g.lineWidth=Math.max(1,(1.1-s.z)*1.8);
    g.beginPath();g.moveTo(px,py);g.lineTo(x+(x===px?1:0),y);g.stroke();
  }
}
function poly(cx,cy,r,n,rot){g.beginPath();for(let i=0;i<=n;i++){const a=rot+i/n*TAU;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}

// ---------- background: paper, dot grid, hairline tunnel, dust, spectrum ticks ----------
function drawBG(R){
  const p=R.pulse,bass=fft.bass,vx=VW/2,vy=viewH/2;
  g.fillStyle=PAPER_HEX;g.fillRect(-20,-20,VW+40,viewH+40);
  // a faint lift in the middle that breathes with the bass
  const gr=g.createRadialGradient(vx,vy,0,vx,vy,VW*0.6);gr.addColorStop(0,ink(0.045+bass*0.05));gr.addColorStop(1,ink(0));g.fillStyle=gr;g.fillRect(0,0,VW,viewH);
  // dot grid drifting with the beat
  const gs=40,o=(R.beat*6)%gs;g.fillStyle=ink(0.09+0.08*p);
  for(let x=-o;x<VW;x+=gs)for(let y=-o;y<viewH;y+=gs)g.fillRect(x,y,1.5,1.5);
  drawStars();
  // tunnel: hairline polygons flowing outwards, one shape per phase
  g.lineWidth=1;const sides=[4,6,3,8,5][R.phase%5];
  for(let i=0;i<10;i++){const k=(((i/10+R.beat*0.0625)%1)+1)%1;g.strokeStyle=ink(k*(0.05+0.18*bass));poly(vx,vy,(0.03+k*k*1.4)*VW*0.6,sides,i*0.22+R.beat*0.05)}
  drawSpectrumBars();
}
// live spectrum as a row of hairline ticks along the bottom edge, mirrored small at the top
function drawSpectrumBars(){
  const n=96,bw=VW/n;
  for(let i=0;i<n;i++){
    const bin=Math.floor(Math.pow(i/n,1.6)*100)+1,v=freq[bin]/255,h=3+v*v*110;
    g.fillStyle=ink(0.1+v*0.3);g.fillRect(i*bw,viewH-h,1.5,h);g.fillRect(i*bw,0,1.5,h*0.3);
    if(v>0.6){g.fillStyle=ink(0.6);g.fillRect(i*bw-1,viewH-h-4,3.5,1.5)}
  }
}

// ---------- world ----------
function drawEnts(R){
  const p=R.pulse,b=R.beat;
  // telegraphs: point emitters get a crosshair reticle with a countdown arc, edge emitters a hatched band
  for(const E of R.ems){
    const k=clamp((b-E.born)/(E.at-E.born),0,1),live=b>=E.at;
    if(E.edge){
      if(live&&E.type==='rain')continue;
      const s=E.edge.side,a=live?0.35:0.25+0.5*k*(0.5+0.5*Math.sin(b*TAU*2)),w=26;
      g.fillStyle=hatch(Math.round(a*10)/10,7);
      if(s===0)g.fillRect(0,0,w,viewH);else if(s===1)g.fillRect(VW-w,0,w,viewH);else if(s===2)g.fillRect(0,0,VW,w);else g.fillRect(0,viewH-w,VW,w);
      g.fillStyle=ink(a);if(s===0)g.fillRect(w,0,1,viewH);else if(s===1)g.fillRect(VW-w,0,1,viewH);else if(s===2)g.fillRect(0,w,VW,1);else g.fillRect(0,viewH-w,VW,1);
      if(E.type==='comet'){const ex=clamp(E.x,14,VW-14),ey=clamp(E.y,14,viewH-14);g.strokeStyle=ink(0.5+0.5*k);g.lineWidth=1.5;poly(ex,ey,12+(1-k)*14,3,b*3)}
      continue;
    }
    const rr=live?20+p*8:56-k*36;
    g.strokeStyle=ink(live?0.9:0.3+k*0.5);g.lineWidth=1.5;g.strokeRect(E.x-rr,E.y-rr,rr*2,rr*2);
    if(!live){
      g.fillStyle=ink(0.5*k);const L=rr+14;g.fillRect(E.x-L,E.y,L-rr+4,1);g.fillRect(E.x+rr-4,E.y,L-rr+4,1);g.fillRect(E.x,E.y-L,1,L-rr+4);g.fillRect(E.x,E.y+rr-4,1,L-rr+4);
      g.strokeStyle=ink(0.9*k);g.lineWidth=2;g.beginPath();g.arc(E.x,E.y,10,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();
    }
  }
  // hazards get a faint halo so they read against busy frames
  const gS=glowSprite();
  for(const e of R.ents)if(e.k===1){const s=36*Math.min(1,e.age*5);g.drawImage(gS,e.x-s,e.y-s,s*2,s*2)}
  // shard motion trails
  g.strokeStyle=ink(0.28);g.lineWidth=1;g.beginPath();
  for(const e of R.ents)if(e.k===1&&!e.mag){g.moveTo(e.x,e.y);g.lineTo(e.x-e.vx*0.14,e.y-e.vy*0.14)}
  g.stroke();
  // notes: thin open rings, nothing inside (safe = outline)
  g.strokeStyle=ink(0.85);g.lineWidth=1.5;g.beginPath();
  for(const e of R.ents)if(e.k===0){const s=(6+p*2)*Math.min(1,e.age*5);g.moveTo(e.x+s,e.y);g.arc(e.x,e.y,s,0,TAU)}
  g.stroke();
  // converted shards: bold plus signs inside an outline square (reward)
  g.fillStyle=ink();g.strokeStyle=ink(0.6);g.lineWidth=1;
  for(const e of R.ents)if(e.k===2){g.save();g.translate(e.x,e.y);g.rotate(e.rot*0.5);g.fillRect(-7,-1.75,14,3.5);g.fillRect(-1.75,-7,3.5,14);g.strokeRect(-9.5,-9.5,19,19);g.restore()}
  // shards: big solid darts pointing where they fly (danger = solid, sharp, moving)
  g.fillStyle=ink();g.beginPath();
  for(const e of R.ents)if(e.k===1){const s=Math.min(1,e.age*5),sp=Math.hypot(e.vx,e.vy),a=sp>1?Math.atan2(e.vy,e.vx):e.rot,c=Math.cos(a),n=Math.sin(a),L=15*s,W=8*s,B=7*s;
    g.moveTo(e.x+c*L,e.y+n*L);g.lineTo(e.x-c*B-n*W,e.y-n*B+c*W);g.lineTo(e.x-c*B*0.35,e.y-n*B*0.35);g.lineTo(e.x-c*B+n*W,e.y-n*B-c*W);g.closePath()}
  g.fill();
}
// ---------- ship skins (unlocked by level): all paper bodies with an ink rim and a solid core ----------
function shipShape(id,pu=0){
  g.fillStyle=paper();g.strokeStyle=ink();g.lineWidth=2.5;g.beginPath();
  if(id==='needle'){g.moveTo(14,0);g.lineTo(0,5);g.lineTo(-14,0);g.lineTo(0,-5);g.closePath()}
  else if(id==='ring'){g.arc(0,0,10,0,TAU);g.moveTo(5,0);g.arc(0,0,5,0,TAU,true)}
  else if(id==='cross'){const a=4,c=11;g.moveTo(a,-c);g.lineTo(a,-a);g.lineTo(c,-a);g.lineTo(c,a);g.lineTo(a,a);g.lineTo(a,c);g.lineTo(-a,c);g.lineTo(-a,a);g.lineTo(-c,a);g.lineTo(-c,-a);g.lineTo(-a,-a);g.lineTo(-a,-c);g.closePath()}
  else if(id==='square'){g.rect(-9,-9,18,18)}
  else if(id==='star'){for(let i=0;i<8;i++){const r=i%2?4.5:12,an=i*Math.PI/4;g.lineTo(Math.cos(an)*r,Math.sin(an)*r)}g.closePath()}
  else{g.moveTo(10,0);g.lineTo(0,10);g.lineTo(-10,0);g.lineTo(0,-10);g.closePath()}
  g.fill('evenodd');g.stroke();
  if(id==='ring'){g.fillStyle=ink();g.beginPath();g.arc(0,0,2+pu,0,TAU);g.fill()}
  else{g.fillStyle=ink();g.fillRect(-3-pu,-3-pu,6+pu*2,6+pu*2)}
}
// ---------- trails (unlocked by level) ----------
function drawTrail(R,tr){
  const id=cfg.trail,n=tr.length;
  if(id==='dots'){for(let i=0;i<n;i+=2){const k=i/n;g.fillStyle=ink(0.2+0.7*k);const s=1.5+k*3;g.fillRect(tr[i].x-s/2,tr[i].y-s/2,s,s)}return}
  if(id==='ribbon'){for(let i=1;i<n;i++){const p=tr[i-1],q=tr[i],k=i/n,dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1,w=1+k*9,nx=-dy/l*w,ny=dx/l*w;
      g.fillStyle=ink(0.06+0.3*k);g.beginPath();g.moveTo(p.x+nx,p.y+ny);g.lineTo(q.x+nx,q.y+ny);g.lineTo(q.x-nx,q.y-ny);g.lineTo(p.x-nx,p.y-ny);g.closePath();g.fill()}
    g.strokeStyle=ink(0.9);g.lineWidth=1;g.beginPath();tr.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.lineTo(R.x,R.y);g.stroke();return}
  if(id==='ladder'){g.strokeStyle=ink(0.7);g.lineWidth=1;g.beginPath();
    for(let i=2;i<n;i+=3){const p=tr[i-2],q=tr[i],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1,w=3+i/n*8,nx=-dy/l*w,ny=dx/l*w;g.moveTo(q.x+nx,q.y+ny);g.lineTo(q.x-nx,q.y-ny)}g.stroke();
    for(const sd of[-1,1]){g.beginPath();for(let i=1;i<n;i++){const p=tr[i-1],q=tr[i],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1,w=sd*(3+i/n*8);const x=q.x-dy/l*w,y=q.y+dx/l*w;i>1?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=ink(0.35);g.stroke()}return}
  g.strokeStyle=ink(0.18);g.lineWidth=6;g.beginPath();tr.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.lineTo(R.x,R.y);g.stroke();
  g.strokeStyle=ink(0.85);g.lineWidth=1.5;g.stroke();
}
// ---------- ghost of the best run: a dashed outline ship replaying your best path ----------
function drawGhost(R){
  const G=ghostAt(R);if(!G)return;
  const [x,y]=G;if(Math.hypot(x-R.x,y-R.y)<8)return;
  g.save();g.translate(x,y);g.rotate(R.beat*Math.PI*0.5);g.strokeStyle=ink(0.4);g.lineWidth=1.2;g.setLineDash([3,3]);
  g.beginPath();g.moveTo(11,0);g.lineTo(0,11);g.lineTo(-11,0);g.lineTo(0,-11);g.closePath();g.stroke();g.setLineDash([]);g.restore();
  label('BEST',x,y-20,7,ink(0.35),'center');
}
function drawPlayer(R){
  const b=R.beat,frac=b-Math.floor(b),tr=R.trail,od=b<R.odUntil;
  g.lineCap='round';g.lineJoin='round';
  if(tr.length>1)drawTrail(R,tr);
  if(!R.demo&&cfg.ghost)drawGhost(R);
  // approach square: closes onto the ship exactly on each beat (timing guide)
  if(!R.demo&&b>-1){const k=1-frac,rr=16+k*44,ready=b>=R.cool&&R.ch>=1;
    g.strokeStyle=ink(ready?0.12+0.6*(1-k):0.07);g.lineWidth=1.5;g.save();g.translate(R.x,R.y);g.rotate(Math.PI/4);g.strokeRect(-rr,-rr,rr*2,rr*2);g.restore();
    if(ready&&k>0.85){g.strokeStyle=ink((k-0.85)*6);g.lineWidth=2;g.beginPath();g.arc(R.x,R.y,22,0,TAU);g.stroke()}}
  const blink=b<R.inv&&Math.floor(b*8)%2;
  const s=26+R.pulse*10+fft.bass*6;if(!blink)g.drawImage(glowSprite(),R.x-s,R.y-s,s*2,s*2);
  // charge pips
  if(!R.demo){for(let i=0;i<3;i++){const f=clamp(R.ch-i,0,1),an=-Math.PI/2+(i-1)*0.5,x=R.x+Math.cos(an)*27,y=R.y+Math.sin(an)*27;
    if(f>=1){g.fillStyle=ink();g.fillRect(x-2.5,y-2.5,5,5)}else{g.strokeStyle=ink(0.25+f*0.4);g.lineWidth=1;g.strokeRect(x-2,y-2,4,4)}}}
  g.save();g.translate(R.x,R.y);g.globalAlpha=blink?0.3:1;
  // orbit arcs
  g.rotate(-b*Math.PI);g.strokeStyle=ink(0.7);g.lineWidth=1.5;
  for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,15,i*TAU/3,i*TAU/3+1.1);g.stroke()}
  g.rotate(b*Math.PI*1.5);
  // ship: paper diamond with an ink rim and a solid core (inverted in overdrive by the whole frame)
  shipShape(cfg.skin,R.pulse);
  g.restore();g.globalAlpha=1;
  if(od){g.strokeStyle=ink(0.5);g.lineWidth=1;g.setLineDash([3,5]);g.beginPath();g.arc(R.x,R.y,40+R.pulse*10,0,TAU);g.stroke();g.setLineDash([])}
}
function drawFX(){
  for(const p of parts){const a=1-p.l/p.ml;g.fillStyle=ink(a);
    if(p.st){g.save();g.translate(p.x,p.y);g.rotate(p.l*8);g.fillRect(-p.s,-0.6,p.s*2,1.2);g.fillRect(-0.6,-p.s,1.2,p.s*2);g.restore()}
    else g.fillRect(p.x-p.s/2,p.y-p.s/2,p.s*0.8,p.s*0.8)}
  for(const r of rings){if(r.l<0)continue;const a=1-r.l/r.ml;
    if(r.disc){g.fillStyle=ink(a*0.07);g.beginPath();g.arc(r.x,r.y,r.r,0,TAU);g.fill();continue}
    if(r.dash)g.setLineDash(r.dash);
    g.strokeStyle=ink(a*0.85);g.lineWidth=1+a*r.w*0.5;g.beginPath();g.arc(r.x,r.y,r.r,0,TAU);g.stroke();
    if(r.dash)g.setLineDash([])}
  // chain links: straight hairlines with a node at each end
  for(const bl of bolts){const a=1-bl.l/bl.ml;
    g.strokeStyle=ink(a);g.lineWidth=1.5;g.beginPath();g.moveTo(bl.x1,bl.y1);g.lineTo(bl.x2,bl.y2);g.stroke();
    g.fillStyle=ink(a);g.fillRect(bl.x2-2,bl.y2-2,4,4)}
  // popups: every judgement has its own shape and motion
  //  PERFECT = big inverted block that pops up, GREAT = outlined box, GOOD = plain text,
  //  MISS = dim struck-through text that sinks, EMPTY / TOO FAST = dashed box with a symbol
  g.textBaseline='middle';
  for(const p of pops){const k=p.l/p.ml,a=1-k*k,x=Math.min(p.x,VW-280);g.globalAlpha=a;
    const t=p.txt;
    if(t==='PERFECT'){const sc=k<0.1?0.6+k/0.1*0.55:1.15-Math.min(0.15,(k-0.1)*0.5),y=p.y-k*44;
      g.save();g.translate(x,y);g.scale(sc,sc);const w=tag('PERFECT',0,0,15);g.fillStyle=ink();g.fillRect(-6,-1,3,3);g.fillRect(w+3,-1,3,3);g.restore()}
    else if(t==='GREAT'){const y=p.y-k*34;spacing(LS);g.font=FL(12);const w=g.measureText(t).width+20;g.strokeStyle=ink();g.lineWidth=1.5;g.strokeRect(x+0.5,y-11.5,w,23);
      g.fillStyle=ink();g.textAlign='left';g.fillText(t,x+10+12*LS/2,y+0.5);spacing(0)}
    else if(t==='GOOD'){const y=p.y-k*24;label(t,x+4,y,12,ink(0.9))}
    else if(t==='MISS'){const y=p.y+k*26,jx=k<0.25?Math.sin(k*90)*3:0;spacing(LS);g.font=FL(12);const w=g.measureText(t).width;g.fillStyle=ink(0.6);g.textAlign='left';g.fillText(t,x+4+jx,y);
      g.fillRect(x+jx,y,w+8,1.5);spacing(0)}
    else if(t==='EMPTY'||t==='TOO FAST'){const y=p.y-k*14,txt=(t==='EMPTY'?'∅ ':'!! ')+t;spacing(LS);g.font=FL(11);const w=g.measureText(txt).width+18;
      g.setLineDash([3,3]);g.strokeStyle=ink(0.55);g.lineWidth=1;g.strokeRect(x+0.5,y-10.5,w,21);g.setLineDash([]);g.fillStyle=ink(0.55);g.textAlign='left';g.fillText(txt,x+9,y+0.5);spacing(0)}
    else{const sc=k<0.12?0.7+k/0.12*0.3:1,y=p.y-k*34;g.font=FM(p.size*0.62*sc,700);spacing(0.06);g.textAlign='left';g.lineJoin='round';g.lineWidth=4;g.strokeStyle=paper(0.85);g.strokeText(t,x,y);g.fillStyle=`rgba(${p.c},1)`;g.fillText(t,x,y);spacing(0)}
    g.globalAlpha=1}
}
function drawOverlays(R){
  if(vign)g.drawImage(vign,0,0,VW,viewH);
  const low=R&&!R.demo&&state==='play'?clamp((40-R.hp)/40,0,1):0;
  // low harmony: the frame closes in with a pulsing black edge and heavier grain
  if(low>0.01){const a=low*(0.45+0.25*Math.sin(performance.now()/120));
    const gr=g.createRadialGradient(VW/2,viewH/2,Math.min(VW,viewH)*0.25,VW/2,viewH/2,Math.max(VW,viewH)*0.7);
    gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,`rgba(0,0,0,${a})`);g.fillStyle=gr;g.fillRect(0,0,VW,viewH)}
  grain(0.035+low*0.06+fx.hurt*0.08);
}
