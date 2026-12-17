// Pulsar - HUD, menu, results, pause screens and the frame loop
'use strict';
// centred text; FL labels get letter spacing, big text a soft drop shadow for legibility over the visuals
function centerText(txt,x,y,size,color,font=FD,maxW){
  const lab=font===FL;if(lab)spacing(LS);
  if(maxW)size=fitFont(txt,font,size,maxW);else g.font=font(size);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
  const ox=lab?size*LS/2:0;
  if(size>=18){g.save();g.shadowColor='rgba(4,2,12,0.65)';g.shadowBlur=size*0.35;g.shadowOffsetY=size*0.06;g.fillText(txt,x+ox,y);g.restore()}
  else g.fillText(txt,x+ox,y);
  if(lab)spacing(0);
}
// left/right aligned caps label
function label(txt,x,y,size,color,align='left'){spacing(LS);g.font=FL(size);g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(txt,align==='right'?x+size*LS:x,y);spacing(0)}
// chromatic-split headline with a light gradient face
function chroma(txt,x,y,size,a=1,sp=4,maxW){
  if(maxW)size=fitFont(txt,FD,size,maxW);else g.font=FD(size);
  g.textAlign='center';g.textBaseline='middle';
  g.save();g.shadowColor=hsl(fx.hue,100,55,0.55*a);g.shadowBlur=size*0.45;g.fillStyle=`rgba(10,4,24,${0.5*a})`;g.fillText(txt,x,y+size*0.05);g.restore();
  g.globalCompositeOperation='lighter';
  g.fillStyle=`rgba(255,40,120,${0.75*a})`;g.fillText(txt,x-sp,y);g.fillStyle=`rgba(40,220,255,${0.75*a})`;g.fillText(txt,x+sp,y);
  g.globalCompositeOperation='source-over';
  const gr=g.createLinearGradient(0,y-size*0.4,0,y+size*0.4);gr.addColorStop(0,`rgba(255,255,255,${a})`);gr.addColorStop(0.55,`rgba(255,255,255,${a})`);gr.addColorStop(1,hsl(fx.hue,100,86,a));
  g.fillStyle=gr;g.fillText(txt,x,y);
}
// frosted panel
function panel(x,y,w,h,r=16,a=0.55,edge){
  rrect(x,y,w,h,r);g.fillStyle=`rgba(8,6,20,${a})`;g.fill();
  g.strokeStyle=edge||'rgba(255,255,255,0.12)';g.lineWidth=1.5;g.stroke();
  const gr=g.createLinearGradient(0,y,0,y+h*0.5);gr.addColorStop(0,'rgba(255,255,255,0.07)');gr.addColorStop(1,'rgba(255,255,255,0)');
  rrect(x+1,y+1,w-2,h*0.5,r);g.fillStyle=gr;g.fill();
}
function btn(id,x,y,w,h,label,primary,hover){
  buttons.push({id,x,y,w,h});
  const hv=hover??(input.mouse&&input.px!=null&&input.px>=x&&input.px<=x+w&&input.py>=y&&input.py<=y+h);
  if(primary){
    g.save();g.shadowColor=hsl(fx.hue,100,60);g.shadowBlur=hv?36:20;
    const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,hsl(fx.hue,100,hv?70:62));gr.addColorStop(1,hsl((fx.hue+40)%360,100,hv?66:56));
    rrect(x,y,w,h,h/2);g.fillStyle=gr;g.fill();g.restore();
  }else{rrect(x,y,w,h,h/2);g.fillStyle=hv?'rgba(255,255,255,0.16)':'rgba(255,255,255,0.07)';g.fill();g.strokeStyle=hv?'rgba(255,255,255,0.7)':'rgba(255,255,255,0.3)';g.lineWidth=2;g.stroke()}
  if(label.length===1)centerText(label,x+w/2,y+h/2-2,h*0.6,'#fff',s=>FU(s,400));else centerText(label,x+w/2,y+h/2+1,Math.min(17,h*0.29),primary?'#08060f':'#fff',FL,w-20);
}
function miniEq(x,y,w,h,col,n=5){const bw=w/n;for(let i=0;i<n;i++){const v=freq[2+i*9]/255,hh=2+v*h;g.fillStyle=col;g.fillRect(x+i*bw,y+h-hh,bw-2,hh)}}

// ---------- in-game HUD ----------
function drawHUD(R){
  const H=fx.hue,ib=R.beat<0?0:R.beat%PB,od=R.beat<R.odUntil,acc=hsl((H+160)%360,100,65);
  // phase progress along the top edge with beat ticks
  g.fillStyle='rgba(255,255,255,0.08)';g.fillRect(0,0,VW,6);
  const gr=g.createLinearGradient(0,0,VW,0);gr.addColorStop(0,hsl(H,100,55));gr.addColorStop(1,hsl((H+60)%360,100,70));
  g.fillStyle=gr;g.fillRect(0,0,VW*ib/PB,6);
  g.fillStyle='rgba(5,3,12,0.7)';for(let i=1;i<8;i++)g.fillRect(VW*i/8-1,0,2,6);
  // score panel
  panel(16,18,300,148);
  const bs=1+R.bump*0.12;
  g.save();g.translate(32,64);g.scale(bs,bs);g.textAlign='left';g.textBaseline='alphabetic';g.font=FD(52);g.fillStyle='#fff';g.fillText(fmt(R.disp),0,0);g.restore();
  label((R.mode==='daily'?'DAILY · ':'')+'BEST '+fmt(Math.max(R.best||0,R.score)),34,88,12,'rgba(255,255,255,0.55)');
  const mx=62,my=128,frac=(R.combo%40)/40,mxx=R.mult>=8;
  g.lineWidth=6;g.strokeStyle='rgba(255,255,255,0.1)';g.beginPath();g.arc(mx,my,24,0,TAU);g.stroke();
  g.strokeStyle=mxx?'#ffe27a':acc;g.beginPath();g.arc(mx,my,24,-Math.PI/2,-Math.PI/2+(mxx?1:frac)*TAU);g.stroke();
  centerText('x'+R.mult,mx,my+2,22,mxx?'#ffe27a':'#fff');
  label('MULTIPLIER',98,my-11,11,'rgba(255,255,255,0.5)');
  g.textAlign='left';g.font=FD(19);g.fillStyle='#fff';g.fillText(R.combo,98,my+12);const cwid=g.measureText(R.combo).width;g.font=FU(13,600);g.fillStyle='rgba(255,255,255,0.6)';g.fillText(' combo',98+cwid+2,my+13);
  // harmony / overdrive panel
  const bw=Math.min(250,VW*0.24),px=VW-bw-48;
  panel(px-16,18,bw+48,112);
  label('HARMONY',px,40,11,'rgba(255,255,255,0.6)');
  g.textAlign='right';g.font=FD(14);g.fillStyle='#fff';g.fillText(Math.ceil(R.hp)+'%',px+bw,40);
  const low=R.hp<35&&Math.floor(R.beat*4)%2;
  for(let i=0;i<10;i++){const f=clamp(R.hp/10-i,0,1),cw=bw/10;rrect(px+i*cw+1,50,cw-3,12,3);g.fillStyle='rgba(255,255,255,0.08)';g.fill();
    if(f>0){rrect(px+i*cw+1,50,(cw-3)*f,12,3);g.fillStyle=low?'#ff3d6e':hsl(330+i*3,100,65);g.fill()}}
  label(od?'OVERDRIVE ACTIVE':'OVERDRIVE',px,84,11,od?`hsl(${(R.beat*90)%360},100%,70%)`:'rgba(255,255,255,0.6)');
  rrect(px,94,bw,10,5);g.fillStyle='rgba(255,255,255,0.08)';g.fill();
  const of=od?(R.odUntil-R.beat)/8:R.od;
  if(of>0){rrect(px,94,bw*of,10,5);g.fillStyle=od?`hsl(${(R.beat*90)%360},100%,65%)`:'#ffe27a';g.save();g.shadowColor='#ffe27a';g.shadowBlur=of>=0.99||od?16:0;g.fill();g.restore()}
  // phase label (top centre)
  if(VW>=820)centerText(NAMES[Math.min(R.phase,NAMES.length-1)],VW/2,30,20,'rgba(255,255,255,0.85)');
  if(VW>=820)centerText('PHASE '+(R.phase+1)+'  ·  '+Math.min(PB,Math.floor(ib)+1)+'/'+PB,VW/2,52,13,'rgba(255,255,255,0.45)',FL);
  // current mode chip (top centre, under the phase label)
  {const mi=MODE_INFO[R.gm],w=150,wide=VW>=820,x=wide?VW/2-w/2:VW-16-w,y=wide?66:142;rrect(x,y,w,26,13);g.fillStyle=`rgba(${mi.col},0.18)`;g.fill();g.strokeStyle=`rgba(${mi.col},0.7)`;g.lineWidth=1.5;g.stroke();
   centerText(mi.name+' MODE',x+w/2,y+14,13,`rgb(${mi.col})`,FL)}
  // now playing (bottom left)
  panel(16,viewH-58,250,42,12,0.45);miniEq(30,viewH-48,24,22,hsl(H,100,65));
  g.textAlign='left';g.textBaseline='middle';g.font=FD(14);g.fillStyle='#fff';g.fillText(track.name,64,viewH-43);
  g.font=FU(12,600);g.fillStyle='rgba(255,255,255,0.5)';g.fillText(track.genre+' · '+track.bpm+' BPM',64,viewH-27);
  // countdown during the build-up
  if(state==='play'&&R.beat>=0&&ib>=28){const n=PB-Math.floor(ib),k=ib%1;chroma(String(n),VW/2,viewH/2,170+(1-k)*80,0.1+0.2*(1-k),6*(1-k))}
}
function drawBanner(){
  const B=fx.banner;if(!B)return;
  const t=B.t,a=t<0.15?t/0.15:t>1.8?Math.max(0,1-(t-1.8)/0.6):1,sc=1+Math.max(0,0.35-t)*1.4,y=B.small?viewH*0.72:viewH*0.34,h=B.small?96:140;
  const gr=g.createLinearGradient(0,0,VW,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(0.5,`rgba(0,0,0,${0.5*a})`);gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr;g.fillRect(0,y-h/2,VW,h);
  const w=VW*Math.min(1,t*3);g.fillStyle=hsl(fx.hue,100,65,0.8*a);g.fillRect(VW/2-w/2,y-h/2,w,2);g.fillRect(VW/2-w/2,y+h/2-2,w,2);
  chroma(B.a,VW/2,y-8,Math.min(B.small?56:84,VW*0.085)*sc,a,4+fx.flash*14,VW*0.9);
  centerText(B.b,VW/2,y+(B.small?30:46),B.small?13:15,`rgba(255,255,255,${0.8*a})`,FL,VW*0.92);
}

// ---------- menu ----------
function drawLogo(cx,cy,size){
  const t=performance.now()/1000,bass=fft.bass,H=fx.hue;
  // radial spectrum ring
  g.globalCompositeOperation='lighter';
  const n=72,r0=size*0.95;
  for(let i=0;i<n;i++){const v=freq[2+(i<n/2?i:n-i)*2]/255,a=i/n*TAU+t*0.15,l=6+v*v*size*0.9;
    g.strokeStyle=hsl((H+i*4)%360,100,65,0.25+v*0.5);g.lineWidth=3;g.beginPath();
    g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0*0.55);g.lineTo(cx+Math.cos(a)*(r0+l),cy+Math.sin(a)*(r0+l)*0.55);g.stroke()}
  const gs=softSprite(hslRgb(H,100,60)),gr=size*(2.2+bass*0.6);g.globalAlpha=0.6;g.drawImage(gs,cx-gr,cy-gr*0.6,gr*2,gr*1.2);g.globalAlpha=1;
  g.globalCompositeOperation='source-over';
  // letters bounce on the beat, one after another
  const word='PULSAR';g.font=FD(size);const widths=[...word].map(c=>g.measureText(c).width+size*0.06),tw=widths.reduce((a,b)=>a+b,0);
  let x=cx-tw/2;
  for(let i=0;i<word.length;i++){
    const ph=((t/SPB)-i*0.08)%1,bump=Math.exp(-ph*6)*(0.4+bass)*size*0.08;
    chroma(word[i],x+widths[i]/2,cy-bump,size,1,3+bass*8);x+=widths[i];
  }
}
function drawMenu(){
  const t=performance.now()/1000;
  const gr=g.createLinearGradient(0,0,0,viewH);gr.addColorStop(0,'rgba(5,3,12,0.55)');gr.addColorStop(0.5,'rgba(5,3,12,0.25)');gr.addColorStop(1,'rgba(5,3,12,0.8)');
  g.fillStyle=gr;g.fillRect(0,0,VW,viewH);
  const size=Math.min(150,VW*0.13),cy=viewH*0.19;
  drawLogo(VW/2,cy,size);
  centerText('move freely  ·  pulse on the beat  ·  turn danger into points',VW/2,cy+size*0.68,18,'rgba(255,255,255,0.85)',s=>FU(s,600),VW-40);
  // track carousel
  const narrow=VW<820,n=TRACKS.length,cw=narrow?Math.min(300,VW-140):Math.min(190,(VW-140)/n-12),ch=128,gap=12,shown=narrow?[selTrack]:TRACKS.map((_,i)=>i),tot=shown.length*cw+(shown.length-1)*gap,x0=VW/2-tot/2,cyy=viewH*0.42;
  centerText('SELECT TRACK',VW/2,cyy-22,13,'rgba(255,255,255,0.5)',FL);
  btn('prev',x0-56,cyy+ch/2-22,44,44,'‹',false);btn('next',x0+tot+12,cyy+ch/2-22,44,44,'›',false);
  if(narrow)TRACKS.forEach((T,i)=>{g.fillStyle=i===selTrack?hsl(T.hues[0],100,65):'rgba(255,255,255,0.25)';g.beginPath();g.arc(VW/2+(i-(n-1)/2)*16,cyy+ch+18,4,0,TAU);g.fill()});
  shown.forEach((i,j)=>{const T=TRACKS[i];
    const sel=i===selTrack,x=x0+j*(cw+gap),h0=T.hues[0],lift=sel?-8:0,y=cyy+lift;
    buttons.push({id:'trk'+i,x,y,w:cw,h:ch});
    const hv=input.mouse&&input.px>=x&&input.px<=x+cw&&input.py>=y&&input.py<=y+ch;
    panel(x,y,cw,ch,14,sel?0.75:0.5,sel?hsl(h0,100,65):hv?'rgba(255,255,255,0.4)':undefined);
    if(sel){g.save();g.shadowColor=hsl(h0,100,60);g.shadowBlur=28;rrect(x,y,cw,ch,14);g.strokeStyle=hsl(h0,100,65);g.lineWidth=2.5;g.stroke();g.restore()}
    const cg=g.createLinearGradient(x,y,x+cw,y);cg.addColorStop(0,hsl(h0,100,60));cg.addColorStop(1,hsl(T.hues[1],100,60));g.fillStyle=cg;rrect(x+12,y+12,cw-24,4,2);g.fill();
    g.textAlign='left';g.textBaseline='middle';
    label(T.genre.toUpperCase(),x+14,y+32,10,hsl(h0,100,75,0.9));
    fitFont(T.name,FD,21,cw-28);g.textAlign='left';g.fillStyle='#fff';g.fillText(T.name,x+14,y+57);
    g.font=FU(13,600);g.fillStyle='rgba(255,255,255,0.6)';g.fillText(T.bpm+' BPM',x+14,y+82);
    g.fillText('BEST '+fmt(bestOf(T)),x+14,y+104);
    if(sel&&mus.preview)miniEq(x+cw-40,y+70,26,26,hsl(h0,100,70),4);
  });
  // play buttons
  const bw=Math.min(280,VW*0.3),bh=62,by=viewH*0.66,dt=TRACKS[dailyTrack()];
  btn('play',VW/2-bw-10,by,bw,bh,'PLAY',true);btn('daily',VW/2+10,by,bw,bh,'DAILY RUN',false);
  centerText(track.name+'  ·  best '+fmt(bestOf(track)),VW/2-bw/2-10,by+bh+22,14,'rgba(255,255,255,0.6)',FU);
  centerText(dt.name+'  ·  today '+fmt(store.get('pulsar.daily.'+today(),0)),VW/2+bw/2+10,by+bh+22,14,'rgba(255,255,255,0.6)',FU);
  // how to play strip
  const ly=viewH*0.85,items=[['DRIFT','move · tap to pulse'],['RUNNER','tap flips gravity'],['ORBIT','tap reverses'],['ON BEAT','tap as the ring closes'],['RED','turns gold in a pulse']];
  const per=narrow?3:items.length,iw=Math.min(210,(VW-40)/per);
  items.forEach((it,i)=>{const row=Math.floor(i/per),cnt=Math.min(per,items.length-row*per),x=VW/2+(i%per-(cnt-1)/2)*iw,y=ly+row*52;centerText(it[0],x,y,14,`rgb(${i<3?MODE_INFO[MODES[i]].col:i===4?'255,111,159':'255,240,150'})`);centerText(it[1],x,y+20,narrow?12:13,'rgba(255,255,255,0.55)',FU)});
  if(!mus.preview)centerText('click anywhere to hear the track',VW/2,viewH-28,14,`rgba(255,255,255,${0.35+0.25*Math.sin(t*3)})`,FL);
  btn('mute',VW-130,viewH-56,106,38,muted?'SOUND OFF':'SOUND ON',false);
}

// ---------- results ----------
function drawOver(){
  const R=run,t=(performance.now()-overAt)/1000;
  g.fillStyle=`rgba(5,3,12,${Math.min(0.72,t*1.5)})`;g.fillRect(0,0,VW,viewH);
  if(t<0.25)return;
  const cx=VW/2,cy=viewH/2,k=clamp((t-0.3)/1.1,0,1),e=1-Math.pow(1-k,3),pw=Math.min(760,VW-40),ph=560,pin=Math.min(1,(t-0.25)*4);
  g.save();g.translate(cx,cy);g.scale(0.9+0.1*pin,0.9+0.1*pin);g.globalAlpha=pin;
  panel(-pw/2,-ph/2,pw,ph,24,0.6,R.rank?R.rank[2]+'66':undefined);g.translate(-cx,-cy);
  centerText('HARMONY LOST  ·  '+track.name.toUpperCase(),cx,cy-245,15,'rgba(255,255,255,0.6)',FL);
  centerText(fmt(R.score*e),cx,cy-200,64,'#fff',FD,pw-60);
  if(R.newBest&&t>1.4)chroma('NEW BEST!',cx,cy-150,28,1,3);
  else if(!R.newBest)centerText('best '+fmt(R.best),cx,cy-150,17,'rgba(255,255,255,0.55)',FU);
  if(t>1.4){
    if(!rankPlayed){rankPlayed=true;SFX.rank();ring(cx,cy-50,R.rank?hexRgb(R.rank[2]):'255,255,255',30,0.8,10);burst(cx,cy-50,60,hexRgb(R.rank[2]),8,true);fx.shake=10}
    const rk=R.rank,s=1+Math.max(0,1.65-t)*2.5;
    g.save();g.translate(cx,cy-50);g.rotate(Math.max(0,1.65-t)*0.6);g.scale(s,s);g.font=FD(116);g.textAlign='center';g.textBaseline='middle';g.shadowColor=rk[2];g.shadowBlur=50;g.fillStyle=rk[2];g.fillText(rk[0],0,0);g.restore();g.shadowBlur=0;
    const nx=RANKS.find(r=>r[1]>R.score),pr=nx?clamp((R.score-R.rank[1])/(nx[1]-R.rank[1]),0,1):1,bw2=300;
    rrect(cx-bw2/2,cy+20,bw2,6,3);g.fillStyle='rgba(255,255,255,0.1)';g.fill();rrect(cx-bw2/2,cy+20,bw2*pr*Math.min(1,(t-1.4)*2),6,3);g.fillStyle=rk[2];g.fill();
    centerText(nx?`next rank ${nx[0]} at ${fmt(nx[1])}  (+${fmt(nx[1]-R.score)})`:'maximum rank',cx,cy+44,15,'rgba(255,255,255,0.75)',FU);
  }
  const acc=R.pulses?Math.round(R.perfects/R.pulses*100):0;
  const st=[['PHASE',R.phase+1],['MAX MULT','x'+R.maxMult],['PERFECT',acc+'%'],['BEST CHAIN',R.bestChain],['DODGES',R.dodges]];
  const cw=Math.min(132,(pw-60)/5),sx0=cx-(cw+8)*2.5+4;
  st.forEach((s,i)=>{const x=sx0+(cw+8)*i,a=clamp((t-0.5-i*0.12)*4,0,1),y=cy+70+(1-a)*14;g.globalAlpha=a*pin;
    rrect(x,y,cw,66,12);g.fillStyle='rgba(255,255,255,0.06)';g.fill();
    centerText(String(s[1]),x+cw/2,y+27,24,'#fff',FD,cw-16);centerText(s[0],x+cw/2,y+50,10,'rgba(255,255,255,0.55)',FL,cw-12)});
  g.globalAlpha=pin;
  if(t>0.7){const bw=Math.min(240,pw*0.36);btn('retry',cx-bw-10,cy+170,bw,56,'RETRY',true);btn('menu',cx+10,cy+170,bw,56,'MENU',false);
    centerText('space to retry  ·  esc for menu',cx,cy+250,13,'rgba(255,255,255,0.45)',FU)}
  g.restore();g.globalAlpha=1;
}
const hexRgb=h=>{const n=parseInt(h.slice(1),16);return`${n>>16&255},${n>>8&255},${n&255}`};
function drawPause(){
  g.fillStyle='rgba(5,3,12,0.7)';g.fillRect(0,0,VW,viewH);
  panel(VW/2-260,viewH/2-130,520,260,24,0.6);
  chroma('PAUSED',VW/2,viewH/2-60,72);
  btn('resume',VW/2-210,viewH/2+10,200,54,'RESUME',true);btn('menu',VW/2+10,viewH/2+10,200,54,'MENU',false);
  centerText('space to resume  ·  esc for menu',VW/2,viewH/2+95,14,'rgba(255,255,255,0.55)',FU);
}

// ---------- frame ----------
function draw(){
  buttons=[];const R=state==='menu'?demo:run;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#05030c';g.fillRect(0,0,cv.width,cv.height);
  const sh=state==='play'?Math.min(fx.shake,12):fx.shake,ox=(Math.random()-0.5)*sh,oy=(Math.random()-0.5)*sh,z=1+R.pulse*0.008+fft.bass*0.006+fx.zoom+(fx.bgPunch||0)*0.03;
  g.setTransform(S*z,0,0,S*z,ox*S+(1-z)*cv.width/2,oy*S+(1-z)*cv.height/2);
  drawBG(R);
  g.setTransform(S,0,0,S,ox*S,oy*S);
  drawMode(R);drawEnts(R);if(state!=='over')drawPlayer(R);drawFX();
  g.setTransform(S,0,0,S,0,0);
  drawOverlays(R);
  if(state==='play'||state==='over')drawHUD(R);
  drawBanner();
  if(state==='menu')drawMenu();if(state==='over')drawOver();if(state==='play'&&paused)drawPause();
  if(fx.flash>0){g.fillStyle=`rgba(${fx.flashC},${fx.flash*0.45})`;g.fillRect(0,0,VW,viewH)}
  if(fx.glitch>0){g.setTransform(1,0,0,1,0,0);for(let i=0;i<8;i++){const h=Math.random()*cv.height*0.08,y=Math.random()*cv.height,dx=(Math.random()-0.5)*90*fx.glitch*DPR;g.drawImage(cv,0,y,cv.width,h,dx,y,cv.width,h)}}
}
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(frame)}
