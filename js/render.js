// Pulsar - sprites and drawing
'use strict';
// ---------- sprites ----------
const spr={};
function sprite(key,size,draw){
  if(spr[key])return spr[key];
  const c=document.createElement('canvas');c.width=c.height=size*2;const x=c.getContext('2d');x.translate(size,size);draw(x,size);return spr[key]=c;
}
function glowSprite(rgb){return sprite('g'+rgb,64,(x,s)=>{const gr=x.createRadialGradient(0,0,0,0,0,s);gr.addColorStop(0,`rgba(${rgb},0.9)`);gr.addColorStop(0.25,`rgba(${rgb},0.35)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(-s,-s,s*2,s*2)})}
const hslRgb=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return`${Math.round(f(0)*255)},${Math.round(f(8)*255)},${Math.round(f(4)*255)}`};
const hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;

// ---------- drawing ----------
function poly(cx,cy,r,n,rot){g.beginPath();for(let i=0;i<=n;i++){const a=rot+i/n*TAU;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
function drawBG(R){
  const H=fx.hue,p=R.pulse,vx=VW/2,vy=viewH/2;
  const gr=g.createRadialGradient(vx,vy,0,vx,vy,VW*0.75);gr.addColorStop(0,hsl(H,75,9+p*6));gr.addColorStop(1,hsl(H,60,2.5));
  g.fillStyle=gr;g.fillRect(0,0,VW,viewH);
  g.globalCompositeOperation='lighter';g.lineWidth=2;
  const sides=[4,6,3,8,5][R.phase%5];
  for(let i=0;i<12;i++){const t=(((i/12+R.beat*0.0625)%1)+1)%1;g.strokeStyle=hsl((H+i*9)%360,100,60,t*(0.1+0.25*p));poly(vx,vy,(0.03+t*t*1.4)*VW*0.6,sides,i*0.22+R.beat*0.05)}
  // grid that breathes with the kick
  g.strokeStyle=hsl(H,100,70,0.05+0.07*p);g.lineWidth=1;g.beginPath();
  const gs=64,ox=(R.beat*12)%gs;
  for(let x=-ox;x<VW;x+=gs){g.moveTo(x,0);g.lineTo(x,viewH)}for(let y=-ox;y<viewH;y+=gs){g.moveTo(0,y);g.lineTo(VW,y)}g.stroke();
  const n=40,bw=VW/n;
  for(let i=0;i<n;i++){const v=Math.abs(Math.sin(i*1.7+R.beat*3.1)*Math.sin(i*0.37+R.beat*1.3)),h=6+v*(20+60*p);g.fillStyle=hsl((H+i*3)%360,100,60,0.13);g.fillRect(i*bw+2,viewH-h,bw-4,h);g.fillRect(i*bw+2,0,bw-4,h*0.6)}
  g.globalCompositeOperation='source-over';
}
function drawEnts(R){
  const H=Math.round(fx.hue/10)*10,p=R.pulse;
  const noteRgb=hslRgb(H,90,70),gN=glowSprite(noteRgb),gS=glowSprite('255,50,90'),gG=glowSprite('255,205,70');
  g.globalCompositeOperation='lighter';
  // emitter telegraphs
  for(const E of R.ems){
    const k=clamp((R.beat-E.born)/(E.at-E.born),0,1),live=R.beat>=E.at;
    g.strokeStyle=`rgba(255,80,130,${live?0.8:0.25+k*0.5})`;g.lineWidth=live?3:2;
    poly(E.x,E.y,live?22+p*8:60-k*40,6,R.beat*2);
    if(!live){g.strokeStyle=`rgba(255,255,255,${k*0.6})`;g.beginPath();g.arc(E.x,E.y,10+k*10,0,TAU*k);g.stroke()}
  }
  for(const e of R.ents){const s=e.k===1?44:e.k===2?40:34+p*8;g.drawImage(e.k===1?gS:e.k===2?gG:gN,e.x-s,e.y-s,s*2,s*2)}
  g.globalCompositeOperation='source-over';
  g.fillStyle=`rgb(${noteRgb})`;g.beginPath();
  for(const e of R.ents)if(e.k===0){const s=6+p*2.5;g.moveTo(e.x+s,e.y);g.lineTo(e.x,e.y+s);g.lineTo(e.x-s,e.y);g.lineTo(e.x,e.y-s)}
  g.fill();
  g.fillStyle='#fff2b0';g.beginPath();
  for(const e of R.ents)if(e.k===2){g.moveTo(e.x+6,e.y);g.arc(e.x,e.y,6,0,TAU)}
  g.fill();
  g.fillStyle='#ff3d6e';g.strokeStyle='#ffd0dc';g.lineWidth=1.5;g.beginPath();
  for(const e of R.ents)if(e.k===1){const s=SR+2;for(let i=0;i<3;i++){const a=e.rot+i*TAU/3,x=e.x+Math.cos(a)*s,y=e.y+Math.sin(a)*s;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
  g.fill();g.stroke();
}
function drawPlayer(R){
  const H=(fx.hue+30)%360,b=R.beat,frac=b-Math.floor(b),tr=R.trail;
  g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
  if(tr.length>1){for(const [w,a] of [[12,0.12],[4,0.5]]){g.strokeStyle=hsl(H,100,65,a);g.lineWidth=w;g.beginPath();tr.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.lineTo(R.x,R.y);g.stroke()}}
  // approach ring: shrinks onto the ship exactly on each beat (timing guide)
  if(!R.demo&&b>-1){const k=1-frac,rr=18+k*70,ready=b>=R.cool;g.strokeStyle=`rgba(255,255,255,${ready?(0.15+0.5*(1-k)):0.08})`;g.lineWidth=2;g.beginPath();g.arc(R.x,R.y,rr,0,TAU);g.stroke()}
  const od=b<R.odUntil,blink=b<R.inv&&Math.floor(b*8)%2;
  if(!R.demo){for(let i=0;i<3;i++){const f=clamp(R.ch-i,0,1),an=-Math.PI/2+(i-1)*0.5;g.fillStyle=f>=1?'rgba(255,240,150,0.95)':`rgba(255,255,255,${0.12+f*0.3})`;g.beginPath();g.arc(R.x+Math.cos(an)*24,R.y+Math.sin(an)*24,f>=1?3.5:2.5,0,TAU);g.fill()}}
  const gs=od?glowSprite('255,230,120'):glowSprite('120,220,255'),s=40+R.pulse*16;
  if(!blink)g.drawImage(gs,R.x-s,R.y-s,s*2,s*2);
  g.globalCompositeOperation='source-over';
  g.save();g.translate(R.x,R.y);g.rotate(b*Math.PI/2);g.globalAlpha=blink?0.35:1;
  g.strokeStyle=od?'#ffe27a':hsl(H,100,70);g.lineWidth=3;g.fillStyle='#fff';
  g.beginPath();g.moveTo(11,0);g.lineTo(0,11);g.lineTo(-11,0);g.lineTo(0,-11);g.closePath();g.stroke();
  g.beginPath();g.arc(0,0,4.5,0,TAU);g.fill();
  g.restore();g.globalAlpha=1;
}
function drawFX(){
  g.globalCompositeOperation='lighter';
  for(const p of parts){const a=1-p.l/p.ml;g.fillStyle=`rgba(${p.c},${a})`;g.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s)}
  for(const r of rings){const a=1-r.l/r.ml;g.strokeStyle=`rgba(${r.c},${a*0.85})`;g.lineWidth=2+a*r.w;g.beginPath();g.arc(r.x,r.y,r.r,0,TAU);g.stroke()}
  g.globalCompositeOperation='source-over';g.textAlign='left';g.textBaseline='middle';
  for(const p of pops){const k=p.l/p.ml,sc=k<0.15?0.6+k/0.15*0.5:1.1-(k-0.15)*0.15;g.font=FD(p.size*sc);g.fillStyle=`rgba(${p.c},${1-k*k})`;g.fillText(p.txt,Math.min(p.x,VW-260),p.y-k*40)}
}
function centerText(txt,x,y,size,color,font=FD){g.font=font(size);g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(txt,x,y)}
function chroma(txt,x,y,size,a=1,sp=4){
  g.font=FD(size);g.textAlign='center';g.textBaseline='middle';g.globalCompositeOperation='lighter';
  g.fillStyle=`rgba(255,40,120,${0.8*a})`;g.fillText(txt,x-sp,y);g.fillStyle=`rgba(40,220,255,${0.8*a})`;g.fillText(txt,x+sp,y);
  g.globalCompositeOperation='source-over';g.fillStyle=`rgba(255,255,255,${a})`;g.fillText(txt,x,y);
}
function btn(id,x,y,w,h,label,primary){
  buttons.push({id,x,y,w,h});
  g.fillStyle=primary?hsl(fx.hue,100,60):'rgba(255,255,255,0.08)';
  g.beginPath();g.roundRect?g.roundRect(x,y,w,h,h/2):g.rect(x,y,w,h);g.fill();
  if(!primary){g.strokeStyle='rgba(255,255,255,0.35)';g.lineWidth=2;g.stroke()}
  centerText(label,x+w/2,y+h/2+1,h*0.42,primary?'#08060f':'#fff');
}
function drawHUD(R){
  const H=fx.hue,ib=R.beat<0?0:R.beat%PB,od=R.beat<R.odUntil;
  g.fillStyle='rgba(255,255,255,0.1)';g.fillRect(0,0,VW,5);g.fillStyle=hsl(H,100,65);g.fillRect(0,0,VW*ib/PB,5);
  g.textAlign='left';g.textBaseline='alphabetic';g.font=FD(46);g.fillStyle='#fff';g.fillText(fmt(R.disp),28,64);
  g.font=FU(16);g.fillStyle='rgba(255,255,255,0.6)';
  g.fillText((R.mode==='daily'?'DAILY  ·  ':'')+'BEST '+fmt(Math.max(R.best||0,R.score))+'   ·   '+NAMES[Math.min(R.phase,NAMES.length-1)],30,90);
  const mx=58,my=140,frac=(R.combo%40)/40;
  g.lineWidth=6;g.strokeStyle='rgba(255,255,255,0.12)';g.beginPath();g.arc(mx,my,28,0,TAU);g.stroke();
  g.strokeStyle=R.mult>=8?'#ffe27a':hsl((H+160)%360,100,65);g.beginPath();g.arc(mx,my,28,-Math.PI/2,-Math.PI/2+(R.mult>=8?1:frac)*TAU);g.stroke();
  centerText('x'+R.mult,mx,my+2,R.mult>=8?26:24,R.mult>=8?'#ffe27a':'#fff');
  // harmony + overdrive (top right)
  const bw=Math.min(260,VW*0.28),bx=VW-bw-28;
  g.textAlign='right';g.font=FU(14,700);g.fillStyle='rgba(255,255,255,0.65)';g.fillText('HARMONY',VW-28,30);
  g.fillStyle='rgba(255,255,255,0.1)';g.fillRect(bx,38,bw,12);
  g.fillStyle=R.hp<35&&Math.floor(R.beat*4)%2?'#ff3d6e':'#ff6f9f';g.fillRect(bx,38,bw*R.hp/100,12);
  g.fillText(od?'OVERDRIVE!':'OVERDRIVE',VW-28,72);
  g.fillStyle='rgba(255,255,255,0.1)';g.fillRect(bx,80,bw,8);
  g.fillStyle=od?`hsl(${(R.beat*90)%360},100%,65%)`:'#ffe27a';g.fillRect(bx,80,bw*(od?(R.odUntil-R.beat)/8:R.od),8);
  if(state==='play'&&R.beat>=0&&ib>=28){const n=PB-Math.floor(ib),k=ib%1;centerText(String(n),VW/2,viewH/2,180+(1-k)*60,`rgba(255,255,255,${0.06+0.14*(1-k)})`)}
}
function drawBanner(){
  const B=fx.banner;if(!B)return;
  const t=B.t,a=t<0.15?t/0.15:t>1.8?Math.max(0,1-(t-1.8)/0.6):1,sc=1+Math.max(0,0.35-t)*1.4,y=viewH*0.34;
  g.fillStyle=`rgba(0,0,0,${0.35*a})`;g.fillRect(0,y-70,VW,140);
  chroma(B.a,VW/2,y-8,Math.min(84,VW*0.075)*sc,a,4+fx.flash*14);
  centerText(B.b,VW/2,y+48,20,`rgba(255,255,255,${0.8*a})`,s=>FU(s,700));
}
function drawMenu(){
  const t=performance.now()/1000,pulse=Math.exp(-((t/SPB)%1)*4);
  const gr=g.createLinearGradient(0,0,0,viewH);gr.addColorStop(0,'rgba(5,3,12,0.6)');gr.addColorStop(0.6,'rgba(5,3,12,0.35)');gr.addColorStop(1,'rgba(5,3,12,0.75)');
  g.fillStyle=gr;g.fillRect(0,0,VW,viewH);
  const cy=viewH*0.27,size=Math.min(160,VW*0.15)*(1+pulse*0.04);
  chroma('PULSAR',VW/2,cy,size,1,3+pulse*7);
  centerText('move freely  ·  pulse on the beat  ·  turn danger into points',VW/2,cy+size*0.62,20,'rgba(255,255,255,0.85)',s=>FU(s,700));
  const bw=Math.min(300,VW*0.4),bh=64,by=viewH*0.53;
  btn('play',VW/2-bw-10,by,bw,bh,'PLAY',true);btn('daily',VW/2+10,by,bw,bh,'DAILY RUN',false);
  centerText('BEST '+fmt(store.get('pulsar.best',0)),VW/2-bw/2-10,by+bh+26,16,'rgba(255,255,255,0.6)',FU);
  centerText('TODAY '+fmt(store.get(bestKey('daily'),0))+'  ·  same seed for everyone',VW/2+bw/2+10,by+bh+26,16,'rgba(255,255,255,0.6)',FU);
  const ly=viewH*0.76;
  centerText('MOVE  mouse / drag / arrows      PULSE  click / tap / space',VW/2,ly,19,'#fff',s=>FU(s,700));
  centerText('Blue notes heal you. Red shards inside your pulse turn gold and set off chain reactions.',VW/2,ly+30,16,'rgba(255,255,255,0.7)',FU);
  centerText('3 pulse charges refill over time. Pulse as the white ring closes for PERFECT: bigger blast, OVERDRIVE.',VW/2,ly+54,16,'rgba(255,255,255,0.7)',FU);
  btn('mute',VW-130,viewH-62,106,40,muted?'SOUND OFF':'SOUND ON',false);
}
function drawOver(){
  const R=run,t=(performance.now()-overAt)/1000;
  g.fillStyle=`rgba(5,3,12,${Math.min(0.8,t*1.5)})`;g.fillRect(0,0,VW,viewH);
  if(t<0.25)return;
  const cx=VW/2,cy=viewH/2,k=clamp((t-0.3)/1.1,0,1),e=1-Math.pow(1-k,3);
  centerText('HARMONY LOST',cx,cy-230,22,'rgba(255,255,255,0.7)',s=>FU(s,700));
  centerText(fmt(R.score*e),cx,cy-180,64,'#fff');
  if(R.newBest&&t>1.4)centerText('NEW BEST!',cx,cy-130,26,`hsl(${(t*300)%360},100%,70%)`);
  else if(!R.newBest)centerText('best '+fmt(R.best),cx,cy-130,18,'rgba(255,255,255,0.55)',FU);
  if(t>1.4){
    if(!rankPlayed){rankPlayed=true;SFX.rank();ring(cx,cy-30,'255,255,255',30);fx.shake=10}
    const rk=R.rank,s=1+Math.max(0,1.65-t)*2.5;
    g.save();g.translate(cx,cy-30);g.scale(s,s);g.font=FD(120);g.textAlign='center';g.textBaseline='middle';g.shadowColor=rk[2];g.shadowBlur=40;g.fillStyle=rk[2];g.fillText(rk[0],0,0);g.restore();g.shadowBlur=0;
    const nx=RANKS.find(r=>r[1]>R.score);
    centerText(nx?`next rank ${nx[0]} at ${fmt(nx[1])}  (+${fmt(nx[1]-R.score)})`:'maximum rank',cx,cy+45,17,'rgba(255,255,255,0.75)',FU);
  }
  const acc=R.pulses?Math.round(R.perfects/R.pulses*100):0;
  const st=[['PHASE',R.phase+1],['MAX MULT','x'+R.maxMult],['PERFECT',acc+'%'],['BEST CHAIN',R.bestChain],['CONVERTED',R.converted]];
  const cw=Math.min(150,(VW-60)/5),sx0=cx-cw*2.5;
  st.forEach((s,i)=>{const x=sx0+cw*i+cw/2,a=clamp((t-0.5-i*0.12)*4,0,1);centerText(String(s[1]),x,cy+100,26,`rgba(255,255,255,${a})`);centerText(s[0],x,cy+128,13,`rgba(255,255,255,${0.55*a})`,s=>FU(s,700))});
  if(t>0.7){const bw=Math.min(260,VW*0.35);btn('retry',cx-bw-10,cy+165,bw,58,'RETRY',true);btn('menu',cx+10,cy+165,bw,58,'MENU',false);
    centerText('space / tap to retry  ·  esc for menu',cx,cy+250,15,'rgba(255,255,255,0.5)',FU)}
}
function drawPause(){g.fillStyle='rgba(5,3,12,0.7)';g.fillRect(0,0,VW,viewH);chroma('PAUSED',VW/2,viewH/2-20,90);centerText('tap or press space to resume  ·  esc for menu',VW/2,viewH/2+50,18,'rgba(255,255,255,0.75)',FU)}
function draw(){
  buttons=[];const R=state==='menu'?demo:run;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#05030c';g.fillRect(0,0,cv.width,cv.height);
  const sh=fx.shake,ox=(Math.random()-0.5)*sh,oy=(Math.random()-0.5)*sh,z=1+R.pulse*0.01;
  g.setTransform(S*z,0,0,S*z,ox*S+(1-z)*cv.width/2,oy*S+(1-z)*cv.height/2);
  drawBG(R);drawEnts(R);if(state!=='over')drawPlayer(R);drawFX();
  g.setTransform(S,0,0,S,0,0);
  if(state==='play'||state==='over')drawHUD(R);
  drawBanner();
  if(state==='menu')drawMenu();if(state==='over')drawOver();if(state==='play'&&paused)drawPause();
  if(fx.flash>0){g.fillStyle=`rgba(${fx.flashC},${fx.flash*0.45})`;g.fillRect(0,0,VW,viewH)}
  if(fx.glitch>0){g.setTransform(1,0,0,1,0,0);for(let i=0;i<7;i++){const h=Math.random()*cv.height*0.08,y=Math.random()*cv.height,dx=(Math.random()-0.5)*80*fx.glitch*DPR;g.drawImage(cv,0,y,cv.width,h,dx,y,cv.width,h)}}
}
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(frame)}
