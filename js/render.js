// Pulsar - sprites, overlays, background, world and effects drawing
'use strict';
// ---------- sprites ----------
const spr={};
function sprite(key,size,draw){
  if(spr[key])return spr[key];
  const c=document.createElement('canvas');c.width=c.height=size*2;const x=c.getContext('2d');x.translate(size,size);draw(x,size);return spr[key]=c;
}
function glowSprite(rgb){return sprite('g'+rgb,64,(x,s)=>{const gr=x.createRadialGradient(0,0,0,0,0,s);gr.addColorStop(0,`rgba(${rgb},0.9)`);gr.addColorStop(0.25,`rgba(${rgb},0.35)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(-s,-s,s*2,s*2)})}
function softSprite(rgb){return sprite('s'+rgb,128,(x,s)=>{const gr=x.createRadialGradient(0,0,0,0,0,s);gr.addColorStop(0,`rgba(${rgb},0.5)`);gr.addColorStop(0.5,`rgba(${rgb},0.15)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(-s,-s,s*2,s*2)})}

// ---------- overlays (vignette + scanlines), rebuilt on resize ----------
let vign=null,scanPat=null;
function buildOverlays(){
  vign=document.createElement('canvas');vign.width=vign.height=256;const v=vign.getContext('2d');
  const gr=v.createRadialGradient(128,128,40,128,128,182);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,0.78)');v.fillStyle=gr;v.fillRect(0,0,256,256);
  const sc=document.createElement('canvas');sc.width=4;sc.height=4;const s=sc.getContext('2d');s.fillStyle='rgba(0,0,0,0.16)';s.fillRect(0,0,4,1);scanPat=g.createPattern(sc,'repeat');
}

// ---------- starfield (3D, warps in overdrive) ----------
const stars=Array.from({length:160},()=>({x:(Math.random()-0.5)*2,y:(Math.random()-0.5)*2,z:Math.random()*1+0.05,pz:0}));
let starSpeed=0.12;
function updateStars(dt,R){
  const target=(R.beat<R.odUntil?1.6:0.12+fft.bass*0.35)+(fx.zoom*6);
  starSpeed=lerp(starSpeed,target,Math.min(1,dt*3));
  for(const s of stars){s.pz=s.z;s.z-=starSpeed*dt;if(s.z<0.04){s.x=(Math.random()-0.5)*2;s.y=(Math.random()-0.5)*2;s.z=1.05;s.pz=s.z}}
}
function drawStars(){
  const cx=VW/2,cy=viewH/2,f=Math.max(VW,viewH)*0.5;
  g.lineCap='round';
  for(const s of stars){
    const x=cx+s.x/s.z*f,y=cy+s.y/s.z*f,px=cx+s.x/s.pz*f,py=cy+s.y/s.pz*f,a=clamp((1.05-s.z)*0.9,0,0.9);
    g.strokeStyle=`rgba(220,235,255,${a})`;g.lineWidth=Math.max(1,(1.1-s.z)*2.6);
    g.beginPath();g.moveTo(px,py);g.lineTo(x+(x===px?0.5:0),y);g.stroke();
  }
}

function poly(cx,cy,r,n,rot){g.beginPath();for(let i=0;i<=n;i++){const a=rot+i/n*TAU;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}

// ---------- background ----------
function drawBG(R){
  const H=fx.hue,p=R.pulse,bass=fft.bass,vx=VW/2,vy=viewH/2,t=performance.now()/1000;
  const gr=g.createRadialGradient(vx,vy,0,vx,vy,VW*0.75);gr.addColorStop(0,hsl(H,75,7+bass*9));gr.addColorStop(1,hsl(H,60,2.2));
  g.fillStyle=gr;g.fillRect(0,0,VW,viewH);
  g.globalCompositeOperation='lighter';
  // nebula clouds
  for(let i=0;i<3;i++){
    const h=(H+[0,50,-60][i]+360)%360,sp=softSprite(hslRgb(h,90,55)),r=VW*(0.38+0.08*i)*(1+bass*0.15);
    const x=vx+Math.cos(t*0.07+i*2.1)*VW*0.28,y=vy+Math.sin(t*0.05+i*1.7)*viewH*0.25;
    g.globalAlpha=0.35+bass*0.25;g.drawImage(sp,x-r,y-r,r*2,r*2);
  }
  g.globalAlpha=1;
  drawStars();
  // tunnel rings
  g.lineWidth=2;const sides=[4,6,3,8,5][R.phase%5];
  for(let i=0;i<12;i++){const k=(((i/12+R.beat*0.0625)%1)+1)%1;g.strokeStyle=hsl((H+i*9)%360,100,60,k*(0.08+0.3*bass));poly(vx,vy,(0.03+k*k*1.4)*VW*0.6,sides,i*0.22+R.beat*0.05)}
  // grid floor that breathes with the kick
  g.strokeStyle=hsl(H,100,70,0.04+0.06*p);g.lineWidth=1;g.beginPath();
  const gs=64,ox=(R.beat*12)%gs;
  for(let x=-ox;x<VW;x+=gs){g.moveTo(x,0);g.lineTo(x,viewH)}for(let y=-ox;y<viewH;y+=gs){g.moveTo(0,y);g.lineTo(VW,y)}g.stroke();
  drawSpectrumBars(H);
  g.globalCompositeOperation='source-over';
}
// live spectrum mirrored along the bottom and top edges
function drawSpectrumBars(H){
  const n=56,bw=VW/n;
  for(let i=0;i<n;i++){
    const bin=Math.floor(Math.pow(i/n,1.6)*100)+1,v=freq[bin]/255,h=4+v*v*150;
    g.fillStyle=hsl((H+i*3)%360,100,60,0.12+v*0.2);
    g.fillRect(i*bw+2,viewH-h,bw-4,h);g.fillRect(i*bw+2,0,bw-4,h*0.45);
    if(v>0.55){g.fillStyle=hsl((H+i*3)%360,100,80,0.5);g.fillRect(i*bw+2,viewH-h-4,bw-4,2)}
  }
}

// ---------- world ----------
function drawEnts(R){
  const H=Math.round(fx.hue/10)*10,p=R.pulse,b=R.beat;
  const noteRgb='120,230,255',gN=glowSprite(noteRgb),gS=glowSprite('255,50,90'),gG=glowSprite('255,205,70');
  g.globalCompositeOperation='lighter';
  // telegraphs: point emitters get a rotating reticle with a countdown arc, edge emitters get a warning band
  for(const E of R.ems){
    const k=clamp((b-E.born)/(E.at-E.born),0,1),live=b>=E.at;
    if(E.edge){
      if(live&&E.type==='rain')continue;
      const s=E.edge.side,a=live?0.25:0.15+0.35*k*(0.5+0.5*Math.sin(b*TAU*2)),w=34;
      const gr=s===0?g.createLinearGradient(0,0,w,0):s===1?g.createLinearGradient(VW,0,VW-w,0):s===2?g.createLinearGradient(0,0,0,w):g.createLinearGradient(0,viewH,0,viewH-w);
      gr.addColorStop(0,`rgba(255,60,110,${a})`);gr.addColorStop(1,'rgba(255,60,110,0)');g.fillStyle=gr;
      if(s===0)g.fillRect(0,0,w,viewH);else if(s===1)g.fillRect(VW-w,0,w,viewH);else if(s===2)g.fillRect(0,0,VW,w);else g.fillRect(0,viewH-w,VW,w);
      if(E.type==='comet'){const ex=clamp(E.x,14,VW-14),ey=clamp(E.y,14,viewH-14);g.strokeStyle=`rgba(255,120,150,${0.5+0.5*k})`;g.lineWidth=2;poly(ex,ey,12+(1-k)*14,3,b*3)}
      continue;
    }
    g.strokeStyle=`rgba(255,80,130,${live?0.8:0.25+k*0.5})`;g.lineWidth=live?3:2;
    poly(E.x,E.y,live?22+p*8:60-k*40,6,b*2);
    if(!live){
      g.setLineDash([6,8]);g.strokeStyle=`rgba(255,80,130,${0.35*k})`;poly(E.x,E.y,80-k*30,12,-b);g.setLineDash([]);
      g.strokeStyle=`rgba(255,255,255,${k*0.7})`;g.lineWidth=3;g.beginPath();g.arc(E.x,E.y,14,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();
    }
  }
  // glows
  for(const e of R.ents){const sc=Math.min(1,e.age*5),s=(e.k===1?44:e.k===2?42:34+p*8)*sc;g.drawImage(e.k===1?gS:e.k===2?gG:gN,e.x-s,e.y-s,s*2,s*2)}
  // shard motion trails
  g.strokeStyle='rgba(255,60,100,0.35)';g.lineWidth=3;g.beginPath();
  for(const e of R.ents)if(e.k===1&&!e.mag){g.moveTo(e.x,e.y);g.lineTo(e.x-e.vx*0.12,e.y-e.vy*0.12)}
  g.stroke();
  g.globalCompositeOperation='source-over';
  // notes: diamond with bright core
  g.fillStyle=`rgb(${noteRgb})`;g.beginPath();
  for(const e of R.ents)if(e.k===0){const s=(6+p*2.5)*Math.min(1,e.age*5);g.moveTo(e.x+s,e.y);g.lineTo(e.x,e.y+s);g.lineTo(e.x-s,e.y);g.lineTo(e.x,e.y-s)}
  g.fill();
  g.fillStyle='#fff';g.beginPath();for(const e of R.ents)if(e.k===0){g.moveTo(e.x+2,e.y);g.arc(e.x,e.y,2,0,TAU)}g.fill();
  // converted: 4-point gold stars
  g.fillStyle='#ffe58a';g.beginPath();
  for(const e of R.ents)if(e.k===2){const s=9;for(let i=0;i<8;i++){const r=i%2?s*0.38:s,a=e.rot+i/8*TAU,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
  g.fill();
  // shards: crystal triangle with a light facet
  g.fillStyle='#ff2f63';g.strokeStyle='#ffd0dc';g.lineWidth=1.5;g.beginPath();
  for(const e of R.ents)if(e.k===1){const s=(SR+2)*Math.min(1,e.age*5);for(let i=0;i<3;i++){const a=e.rot+i*TAU/3,x=e.x+Math.cos(a)*s,y=e.y+Math.sin(a)*s;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
  g.fill();g.stroke();
  g.fillStyle='rgba(255,220,230,0.75)';g.beginPath();
  for(const e of R.ents)if(e.k===1){const s=(SR-2)*Math.min(1,e.age*5);g.moveTo(e.x,e.y);g.lineTo(e.x+Math.cos(e.rot)*s,e.y+Math.sin(e.rot)*s);g.lineTo(e.x+Math.cos(e.rot+2.1)*s*0.6,e.y+Math.sin(e.rot+2.1)*s*0.6);g.closePath()}
  g.fill();
}
function drawPlayer(R){
  const H=(fx.hue+30)%360,b=R.beat,frac=b-Math.floor(b),tr=R.trail,od=b<R.odUntil;
  g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
  if(tr.length>1){for(const [w,a] of [[14,0.1],[5,0.45],[2,0.9]]){g.strokeStyle=od?`hsla(${(b*90)%360},100%,70%,${a})`:hsl(H,100,a>0.8?90:65,a);g.lineWidth=w;g.beginPath();tr.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.lineTo(R.x,R.y);g.stroke()}}
  // approach ring: shrinks onto the ship exactly on each beat (timing guide)
  if(!R.demo&&b>-1){const k=1-frac,rr=20+k*70,ready=b>=R.cool&&R.ch>=1;
    g.strokeStyle=ready?`rgba(255,255,255,${0.15+0.55*(1-k)})`:'rgba(255,255,255,0.07)';g.lineWidth=2+(1-k)*2;g.beginPath();g.arc(R.x,R.y,rr,0,TAU);g.stroke();
    if(ready&&k>0.85){g.strokeStyle=`rgba(255,240,150,${(k-0.85)*5})`;g.lineWidth=3;g.beginPath();g.arc(R.x,R.y,22,0,TAU);g.stroke()}}
  const blink=b<R.inv&&Math.floor(b*8)%2;
  if(od&&!blink){const s=110+R.pulse*30;g.globalAlpha=0.5;g.drawImage(softSprite('255,220,120'),R.x-s,R.y-s,s*2,s*2);g.globalAlpha=1}
  const gs=od?glowSprite('255,230,120'):glowSprite('120,220,255'),s=40+R.pulse*16+fft.bass*10;
  if(!blink)g.drawImage(gs,R.x-s,R.y-s,s*2,s*2);
  g.globalCompositeOperation='source-over';
  // charge pips
  if(!R.demo){for(let i=0;i<3;i++){const f=clamp(R.ch-i,0,1),an=-Math.PI/2+(i-1)*0.5;g.fillStyle=f>=1?'rgba(255,240,150,0.95)':`rgba(255,255,255,${0.12+f*0.3})`;g.beginPath();g.arc(R.x+Math.cos(an)*26,R.y+Math.sin(an)*26,f>=1?3.5:2.5,0,TAU);g.fill()}}
  g.save();g.translate(R.x,R.y);g.globalAlpha=blink?0.35:1;
  // orbit arcs
  g.rotate(-b*Math.PI);g.strokeStyle=od?'#ffe27a':hsl(H,100,72,0.85);g.lineWidth=2;
  for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,16,i*TAU/3,i*TAU/3+1.2);g.stroke()}
  g.rotate(b*Math.PI*1.5);
  g.strokeStyle=od?'#ffe27a':hsl(H,100,70);g.lineWidth=3;g.fillStyle='rgba(10,8,20,0.6)';
  g.beginPath();g.moveTo(10,0);g.lineTo(0,10);g.lineTo(-10,0);g.lineTo(0,-10);g.closePath();g.fill();g.stroke();
  g.fillStyle='#fff';g.beginPath();g.arc(0,0,4+R.pulse*1.5,0,TAU);g.fill();
  g.restore();g.globalAlpha=1;
}
function drawFX(){
  g.globalCompositeOperation='lighter';
  for(const p of parts){const a=1-p.l/p.ml;g.fillStyle=`rgba(${p.c},${a})`;
    if(p.st){g.save();g.translate(p.x,p.y);g.rotate(p.l*8);g.fillRect(-p.s,-0.8,p.s*2,1.6);g.fillRect(-0.8,-p.s,1.6,p.s*2);g.restore()}
    else g.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s)}
  for(const r of rings){const a=1-r.l/r.ml;
    if(r.disc){g.fillStyle=`rgba(${r.c},${a*0.12})`;g.beginPath();g.arc(r.x,r.y,r.r,0,TAU);g.fill();continue}
    g.strokeStyle=`rgba(${r.c},${a*0.85})`;g.lineWidth=2+a*r.w;g.beginPath();g.arc(r.x,r.y,r.r,0,TAU);g.stroke()}
  // chain lightning
  for(const bl of bolts){const a=1-bl.l/bl.ml,r=mulberry(bl.seed*1e5|0);
    g.strokeStyle=`rgba(255,225,130,${a})`;g.lineWidth=2;g.beginPath();g.moveTo(bl.x1,bl.y1);
    const dx=bl.x2-bl.x1,dy=bl.y2-bl.y1,len=Math.hypot(dx,dy)+1,nx=-dy/len,ny=dx/len;
    for(let i=1;i<5;i++){const t=i/5,o=(r()-0.5)*Math.min(30,len*0.3);g.lineTo(bl.x1+dx*t+nx*o,bl.y1+dy*t+ny*o)}
    g.lineTo(bl.x2,bl.y2);g.stroke()}
  g.globalCompositeOperation='source-over';g.textAlign='left';g.textBaseline='middle';
  for(const p of pops){const k=p.l/p.ml,sc=k<0.15?0.6+k/0.15*0.5:1.1-(k-0.15)*0.15,x=Math.min(p.x,VW-280),y=p.y-k*40;
    const a=1-k*k;g.font=FD(p.size*sc);g.lineJoin='round';g.lineWidth=5;
    g.save();g.shadowColor=`rgba(${p.c},${0.7*a})`;g.shadowBlur=14;g.strokeStyle=`rgba(5,3,12,${0.75*a})`;g.strokeText(p.txt,x,y);g.restore();
    g.fillStyle=`rgba(${p.c},${a})`;g.fillText(p.txt,x,y);g.globalAlpha=0.55*a;g.fillStyle='#fff';g.save();g.beginPath();g.rect(x-10,y-p.size,2000,p.size*0.62);g.clip();g.fillText(p.txt,x,y);g.restore();g.globalAlpha=1}
}
function drawOverlays(R){
  if(vign)g.drawImage(vign,0,0,VW,viewH);
  if(scanPat){g.fillStyle=scanPat;g.fillRect(0,0,VW,viewH)}
  const low=R&&!R.demo&&state==='play'?clamp((40-R.hp)/40,0,1):0,a=Math.max(fx.hurt*0.6,low*(0.3+0.25*Math.sin(performance.now()/120)));
  if(a>0.01){
    const gr=g.createRadialGradient(VW/2,viewH/2,Math.min(VW,viewH)*0.3,VW/2,viewH/2,Math.max(VW,viewH)*0.7);
    gr.addColorStop(0,'rgba(255,0,60,0)');gr.addColorStop(1,`rgba(255,0,60,${a})`);g.fillStyle=gr;g.fillRect(0,0,VW,viewH);
  }
}
