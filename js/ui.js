// Pulsar - HUD, menu, results, pause screens and the frame loop (SIGNAL monochrome theme)
'use strict';
const pad2=n=>String(n).padStart(2,'0');
function eqBars(x,y,w,h,col,n=5){const bw=w/n;g.fillStyle=col;for(let i=0;i<n;i++){const v=freq[2+i*9]/255,hh=2+v*h;g.fillRect(x+i*bw,y+h-hh,Math.max(1.5,bw-3),hh)}}

// ---------- in-game HUD: no boxes, just type, hairlines and ticks ----------
function drawHUD(R){
  const ib=R.beat<0?0:R.beat%PB,od=R.beat<R.odUntil,wide=VW>=820,M=wide?28:20;
  // phase progress: one tick per beat along the top edge, bars taller
  const cw=VW/PB;
  for(let i=0;i<PB;i++){const done=i<Math.floor(ib),cur=i===Math.floor(ib),h=i%4===0?7:4;g.fillStyle=ink(cur?1:done?0.55:0.12);g.fillRect(i*cw+1,0,cw-2,cur?h+2:h)}
  // score (top left)
  label('SCORE',M,30,10,ink(0.45));
  const bs=1+R.bump*0.08;g.save();g.translate(M,62);g.scale(bs,bs);g.textAlign='left';g.textBaseline='middle';g.font=FM(38,700);g.fillStyle=ink();g.fillText(fmt(R.disp),-2,0);g.restore();
  if(R.tut)label('TUTORIAL',M,92,10,ink(0.4));
  else{const gh=ghostAt(R),dl=gh?Math.round(R.score-gh[2]):null;
    label((R.mode==='daily'?'DAILY · ':'')+DIFFS[R.diff].n+' · BEST '+fmt(Math.max(R.best||0,R.score))+(dl!=null?'  ·  VS BEST '+(dl>=0?'+':'−')+fmt(Math.abs(dl)):''),M,92,10,ink(dl!=null&&dl<0?0.3:0.4))}
  // multiplier and combo with a hairline that fills toward the next step
  const mxx=R.mult>=8,frac=mxx?1:(R.combo%40)/40;
  g.font=FM(22,700);g.textAlign='left';g.fillStyle=ink();g.fillText('×'+R.mult,M,124);
  const mw=g.measureText('×'+R.mult).width;
  label(R.combo+' COMBO',M+mw+12,119,10,ink(0.6));
  hline(M+mw+12,M+mw+132,131,0.15);g.fillStyle=ink(mxx?1:0.85);g.fillRect(M+mw+12,130,120*frac,2);
  // harmony + overdrive (top right)
  const bw=Math.min(180,VW*0.26),px=VW-M-bw;
  label('HARMONY',px,30,10,ink(0.45));g.font=FM(12,700);g.textAlign='right';g.fillStyle=ink();g.fillText(Math.ceil(R.hp)+'%',VW-M,30);
  const low=R.hp<35&&Math.floor(R.beat*4)%2,segs=20,sw=bw/segs;
  for(let i=0;i<segs;i++){const f=clamp(R.hp/(100/segs)-i,0,1);g.fillStyle=ink(f>0.5?(low?0.4:0.95):0.12);g.fillRect(px+i*sw,42,sw-2,12)}
  label(od?'OVERDRIVE':'OVERDRIVE',px,74,10,ink(0.45));
  const of=od?(R.odUntil-R.beat)/8:R.od;
  if(od||of>=0.99){g.font=FM(10,700);g.textAlign='right';g.fillStyle=ink(0.5+0.5*Math.abs(Math.sin(R.beat*Math.PI)));g.fillText(od?'ACTIVE':'READY',VW-M,74)}
  hline(px,VW-M,88,0.15);g.fillStyle=ink();g.fillRect(px,87,bw*clamp(of,0,1),3);
  // phase + mode (top centre on wide screens, under harmony on narrow ones)
  const mi=MODE_INFO[R.gm];
  if(wide){label('PHASE '+pad2(R.phase+1)+' · '+NAMES[Math.min(R.phase,NAMES.length-1)],VW/2,30,10,ink(0.5),'center');tag(mi.no+'  '+mi.name,VW/2,56,11,'center')}
  else tag(mi.no+'  '+mi.name,VW-M,114,10,'right');
  if(R.gm==='boss'&&R.boss)drawBossHUD(R);
  if(R.tut){drawTut(R);return}
  // now playing (bottom left)
  const ny=viewH-30;eqBars(M,ny-9,18,14,ink(0.85),4);
  label(track.name.toUpperCase(),M+28,ny-4,10,ink(0.85));label(track.genre.toUpperCase()+' · '+track.bpm+' BPM',M+28,ny+10,9,ink(0.4));
  // countdown during the build-up: huge outlined numeral
  if(state==='play'&&R.beat>=0&&ib>=28){const n=PB-Math.floor(ib),k=ib%1,s=200+(1-k)*70;g.font=FD(s);g.textAlign='center';g.textBaseline='middle';g.lineWidth=1.5;g.strokeStyle=ink(0.15+0.35*(1-k));g.strokeText(String(n),VW/2,viewH/2)}
}
// banners: an ink rule draws across, the headline drops in, details below in mono
function drawBanner(){
  const B=fx.banner;if(!B)return;
  const t=B.t,a=t<0.12?t/0.12:t>1.8?Math.max(0,1-(t-1.8)/0.6):1,y=B.small?viewH*0.72:viewH*(B.compact?0.3:0.36),big=B.compact?40:B.small?52:86;
  const w=Math.min(VW*(B.compact?0.4:0.86),980)*Math.min(1,t*3.5),dy=(1-Math.min(1,t*5))*-16;
  // compact (mode change): just the name between two rules, no details
  const top=B.compact?y-big*0.9:y-big*0.85,bot=B.compact?y+big*0.75:y+big;
  g.fillStyle=paper(0.55*a);g.fillRect(0,top,VW,bot-top);
  g.fillStyle=ink(a);g.fillRect(VW/2-w/2,top,w,1.5);g.fillRect(VW/2-w/2,bot,w,1.5);
  headline(B.a,VW/2,(B.compact?y-big*0.05:y-big*0.1)+dy,big,a,2+fx.flash*10,VW*0.86);
  if(B.b)label(B.b.toUpperCase(),VW/2,y+big*0.68,B.small?10:11,ink(0.75*a),'center');
}

// ---------- menu ----------
function drawLogo(x,y,size,align='center',maxW=VW){
  const t=performance.now()/1000,bass=fft.bass,word='PULSAR';
  size=fitFont(word,FD,size,maxW*0.97);const sp=size*0.01,widths=[...word].map(c=>g.measureText(c).width+sp),tw=widths.reduce((a,b)=>a+b,0);
  let cx=align==='center'?x-tw/2:x;const x0=cx;
  for(let i=0;i<word.length;i++){
    const ph=((t/SPB)-i*0.07)%1,bump=Math.exp(-ph*7)*(0.3+bass)*size*0.06;
    headline(word[i],cx+widths[i]/2,y-bump,size,1,1.5+bass*6);cx+=widths[i];
  }
  scope(x0,y+size*0.62,tw,size*0.12,0.75);
  return{x0,w:tw,size};
}
function drawMenu(){
  const t=performance.now()/1000,wide=VW>=820,M=wide?48:24;
  g.fillStyle=paper(0.55);g.fillRect(0,0,VW,viewH);
  // bottom bar
  hline(M,VW-M,viewH-56,0.2);
  label(mus.preview?'▶ PREVIEWING · '+track.name.toUpperCase():'CLICK ANYWHERE TO LISTEN',M,viewH-30,10,mus.preview?ink(0.6):ink(0.35+0.3*Math.abs(Math.sin(t*2))));
  ibtn('mute',VW-M-36,viewH-46,36,32,muted?'mute':'sound',muted?'SOUND OFF':'SOUND ON');
  levelBadge(VW-M-52,viewH-30);
  const dt=TRACKS[dailyTrack()],legend=[['01','DRIFT','move · tap on the beat to pulse'],['02','RUNNER','flip gravity on each obstacle beat'],['03','ORBIT','reverse before the laser fires'],['··','RULE','solid = danger · outline = safe']];
  if(wide){
    // left column: logo, tagline, actions, legend
    const L=drawLogo(M-4,viewH*0.25,150,'left',VW*0.5-M),size=L.size,ly=viewH*0.25;
    g.font=FM(13,400);g.textAlign='left';g.textBaseline='middle';g.fillStyle=ink(0.7);g.fillText('move freely. pulse on the beat. turn danger into points.',M,ly+size*0.95);
    const by=viewH*0.45,bw=Math.min(230,(VW*0.46-M-12)/2);
    btn('play',M,by,bw,56,'PLAY',true);btn('daily',M+bw+12,by,bw,56,'DAILY RUN',false);
    label(track.name.toUpperCase()+' · BEST '+fmt(bestOf(track)),M,by+76,9,ink(0.4));label(dt.name.toUpperCase()+' · TODAY '+fmt(store.get(bestKey('daily'),0)),M+bw+12,by+76,9,ink(0.4));
    subRow(M,by+98,bw*2+12,38);
    const gy=viewH*0.66+40;hline(M,M+bw*2+12,gy-18,0.15);
    legend.forEach((l,i)=>{const y=gy+i*24;label(l[0],M,y,10,ink(0.35));label(l[1],M+36,y,10,ink(0.95));g.font=FM(12,400);g.textAlign='left';g.fillStyle=ink(0.5);g.fillText(l[2],M+120,y)});
    trackList(VW*0.55,viewH*0.17,VW-M-VW*0.55,Math.min(78,(viewH*0.66-LIST_HEAD)/4));
  }else{
    const ly=viewH*0.11,size=drawLogo(VW/2,ly,116,'center',VW-M*2).size;
    centerText('move freely. pulse on the beat.',VW/2,ly+size*0.95,13,ink(0.7),s=>FM(s,400));
    const ty=ly+size*1.55,rh=clamp((viewH-ty-330-LIST_HEAD)/4,38,62);trackList(M,ty,VW-M*2,rh);
    const by=ty+LIST_HEAD+12+rh*4+28,bw=(VW-M*2-12)/2;
    btn('play',M,by,bw,58,'PLAY',true);btn('daily',M+bw+12,by,bw,58,'DAILY RUN',false);
    label('BEST '+fmt(bestOf(track)),M,by+76,9,ink(0.4));label('TODAY '+fmt(store.get(bestKey('daily'),0)),M+bw+12,by+76,9,ink(0.4));
    subRow(M,by+96,VW-M*2,40);
    const gy=by+170;if(gy+legend.length*24<viewH-70){hline(M,VW-M,gy-18,0.15);
      legend.forEach((l,i)=>{const y=gy+i*24;label(l[0],M,y,10,ink(0.35));label(l[1],M+36,y,10,ink(0.95));g.font=FM(11,400);g.textAlign='left';g.fillStyle=ink(0.5);g.fillText(l[2],M+116,y)})}
  }
}
// secondary actions: difficulty selector, settings, progress, tutorial, ranking
function subRow(x,y,w,h){
  const gap=8,iw=h+6,dw=w-(iw+gap)*4;
  btn('diff',x,y,dw,h,'◂ '+DIFFS[cfg.diff].n+' ▸',false);
  ibtn('settings',x+dw+gap,y,iw,h,'settings','SETTINGS');
  ibtn('progress',x+dw+gap+(iw+gap),y,iw,h,'progress','PROGRESS');
  ibtn('tutorial',x+dw+gap+(iw+gap)*2,y,iw,h,'tutorial','TUTORIAL');
  ibtn('rank',x+dw+gap+(iw+gap)*3,y,iw,h,'rank','RANKING');
}
// level badge: "LV 04" + a thin XP bar
function levelBadge(xr,y){
  const lv=levelOf(profile.xp),w=90,x=xr-w;
  label('LV '+pad2(lv.L),x,y-6,10,ink(0.85));label(Math.floor(lv.into)+'/'+lv.need,xr,y-6,8,ink(0.35),'right');
  hline(x,xr,y+7,0.18);g.fillStyle=ink(0.85);g.fillRect(x,y+6,w*lv.into/lv.need,2);
}
// track table: index, name, genre/bpm, best; the selected row is an inverted block
// pack tabs + the current pack's tracks; the selected row is an inverted block
// tabs sit in rows of 3, so 6 series fit on phones too
const TAB_COLS=3,TAB_H=30,LIST_HEAD=30+Math.ceil(PACKS.length/TAB_COLS)*TAB_H;
function trackList(x,y,w,rh){
  const cp=packOf(selTrack),P=PACKS[cp];
  label('SELECT TRACK',x,y,10,ink(0.7));label(P.sub.toUpperCase()+'   ← →',x+w,y,10,ink(0.35),'right');
  // tabs
  const th=TAB_H,tw=w/TAB_COLS;
  PACKS.forEach((Q,i)=>{const tx=x+i%TAB_COLS*tw,ty=y+16+Math.floor(i/TAB_COLS)*th,on=i===cp,hv=input.mouse&&input.px>=tx&&input.px<=tx+tw&&input.py>=ty&&input.py<ty+th;
    buttons.push({id:'pack'+i,x:tx,y:ty,w:tw,h:th});
    if(hv&&!on){g.fillStyle=ink(0.06);g.fillRect(tx,ty,tw,th)}
    label(pad2(i+1),tx+10,ty+th/2,9,ink(on?0.6:0.3));
    spacing(LS);const fs=fitFont(Q.name,FL,10,tw-44);g.textAlign='left';g.textBaseline='middle';g.fillStyle=ink(on?1:0.45);g.fillText(Q.name,tx+32,ty+th/2);spacing(0);
    g.fillStyle=ink(on?1:0.15);g.fillRect(tx+1,ty+th-(on?3:1),tw-2,on?3:1)});
  const y0=y+LIST_HEAD-12+16;
  TRACKS.map((T,i)=>[T,i]).filter(([T])=>T.pack===cp).forEach(([T,i],j)=>{
    const ry=y0+j*rh,sel=i===selTrack,hv=input.mouse&&input.px>=x&&input.px<=x+w&&input.py>=ry&&input.py<ry+rh;
    buttons.push({id:'trk'+i,x,y:ry,w,h:rh});
    if(sel){g.fillStyle=ink();g.fillRect(x,ry+1,w,rh-1)}else if(hv){g.fillStyle=ink(0.07);g.fillRect(x,ry+1,w,rh-1)}
    const c=sel?paper():ink(),c2=sel?paper(0.6):ink(0.45),mid=ry+rh/2;
    label(pad2(j+1),x+14,mid,10,c2);
    const nameW=w*0.5;fitFont(T.name,FD,Math.min(24,rh*0.38),nameW-60);g.textAlign='left';g.textBaseline='middle';g.fillStyle=c;g.fillText(T.name,x+52,mid-rh*0.12);
    label(T.genre.toUpperCase()+' · '+T.bpm,x+52,mid+rh*0.24,9,c2);
    const best=bestOf(T);g.font=FM(14,700);g.textAlign='right';g.fillStyle=best?c:c2;g.fillText(best?fmt(best):'—',x+w-14,mid-rh*0.1);
    label('BEST',x+w-14,mid+rh*0.24,9,c2,'right');
    if(sel&&mus.preview)eqBars(x+w*0.62,mid-10,22,20,paper(0.85),4);
    hline(x,x+w,ry+rh,0.15);
  });
}
const PACK_N=()=>PACKS[packOf(selTrack)].tracks.length;

// ---------- results ----------
function drawOver(){
  const R=run,t=(performance.now()-overAt)/1000;
  g.fillStyle=paper(Math.min(0.86,t*1.8));g.fillRect(0,0,VW,viewH);
  if(t<0.25)return;
  const wide=VW>=820,pin=Math.min(1,(t-0.25)*4),k=clamp((t-0.3)/1.1,0,1),e=1-Math.pow(1-k,3);
  const pw=Math.min(900,VW-40),ph=wide?Math.min(500,viewH-60):Math.min(640,viewH-80),x0=VW/2-pw/2,y0=viewH/2-ph/2;
  g.save();g.globalAlpha=pin;g.translate(0,(1-pin)*14);
  box(x0,y0,pw,ph,0.7,0.18,14);
  const P=wide?36:24;
  label('RUN OVER · HARMONY LOST',x0+P,y0+32,10,ink(0.7));label(track.name.toUpperCase()+(R.mode==='daily'?' · DAILY':'')+' · '+DIFFS[R.diff].n,x0+pw-P,y0+32,10,ink(0.4),'right');hline(x0+P,x0+pw-P,y0+52,0.2);
  const rk=R.rank,nx=RANKS.find(r=>r[1]>R.score),pr=nx?clamp((R.score-rk[1])/(nx[1]-rk[1]),0,1):1;
  // rank block (left / top)
  const rx=wide?x0+P:VW/2,ry=wide?y0+ph*0.42:y0+150,rs=wide?190:150;
  if(t>1.4){
    if(!rankPlayed){rankPlayed=true;SFX.rank();ring(rx+(wide?rs*0.3:0),ry,INK,30,0.8,10);burst(rx+(wide?rs*0.3:0),ry,60,INK,8,true);fx.shake=10;fx.flash=0.5;fx.flashC=INK}
    const s=1+Math.max(0,1.6-t)*1.6;g.save();g.translate(rx,ry);g.scale(s,s);headline(rk[0],0,0,rs,1,3,undefined,wide?'left':'center');g.restore();
    const lx=wide?rx:VW/2-150,ly=ry+rs*0.62,lw=wide?Math.min(300,pw*0.4):300;
    hline(lx,lx+lw,ly,0.2);g.fillStyle=ink();g.fillRect(lx,ly-1,lw*pr*Math.min(1,(t-1.4)*2),3);
    label(nx?`NEXT ${nx[0]} AT ${fmt(nx[1])}  (+${fmt(nx[1]-R.score)})`:'MAXIMUM RANK',lx,ly+18,9,ink(0.55));
    const ns=rankStatus(R);if(ns)label(ns,lx,ly+36,9,ink(R.net.st==='ok'?0.95:0.5));
  }
  // score + stats (right / below)
  const sx=wide?x0+pw*0.5:x0+P,sw=wide?pw*0.5-P:pw-P*2,sy=wide?y0+96:y0+300;
  label('SCORE',sx,sy,10,ink(0.45));
  g.font=FM(Math.min(52,sw/8),700);g.textAlign='left';g.textBaseline='middle';g.fillStyle=ink();g.fillText(fmt(R.score*e),sx-2,sy+38);
  if(R.newBest&&t>1.4)tag('NEW BEST',sx+sw,sy,10,'right');else label('BEST '+fmt(R.best),sx+sw,sy,10,ink(0.4),'right');
  const acc=R.pulses?Math.round(R.perfects/R.pulses*100):0;
  const st=[['PHASE REACHED',pad2(R.phase+1)],['MAX MULTIPLIER','×'+R.maxMult],['PERFECT RATE',acc+'%'],['BEST CHAIN',R.bestChain],['DODGES',R.dodges]];
  st.forEach((s,i)=>{const a=clamp((t-0.5-i*0.1)*4,0,1),y=sy+(wide?90:80)+i*(wide?30:26);g.globalAlpha=a*pin;
    label(s[0],sx,y,10,ink(0.5));g.font=FM(15,700);g.textAlign='right';g.fillStyle=ink();g.fillText(String(s[1]),sx+sw,y);
    g.fillStyle=ink(0.18);for(let d=sx+150;d<sx+sw-60;d+=6)g.fillRect(d,y+1,1.5,1.5)});
  g.globalAlpha=pin;
  // progression: xp gained, level bar, unlocks and new achievements
  if(t>0.9&&R.xpGain!=null){
    const px=wide?sx:x0+P,pw2=wide?sw:pw-P*2,py=wide?sy+250:sy+208,k2=clamp((t-0.9)/1.2,0,1),xpNow=profile.xp-R.xpGain*(1-k2),lv=levelOf(xpNow);
    g.globalAlpha=pin*Math.min(1,(t-0.9)*4);
    label('+'+fmt(Math.round(R.xpGain*k2))+' XP',px,py,10,ink(0.9));label('LV '+pad2(lv.L)+(R.lvAfter>R.lvBefore&&k2>=1?'  ·  LEVEL UP':''),px+pw2,py,10,ink(0.9),'right');
    hline(px,px+pw2,py+14,0.18);g.fillStyle=ink();g.fillRect(px,py+13,pw2*lv.into/lv.need,3);
    const news=[...(R.unlocked||[]).map(u=>'NEW '+u),...(R.newAch||[]).map(a=>'★ '+a)];
    if(news.length){const txt=news.slice(0,3).join('   ')+(news.length>3?'   +'+(news.length-3):'');spacing(LS);fitFont(txt,FL,9,pw2);g.textAlign='left';g.textBaseline='middle';g.fillStyle=ink(0.5+0.4*Math.abs(Math.sin(t*3)));g.fillText(txt,px,py+29);spacing(0)}
    g.globalAlpha=pin;
  }
  if(t>0.7){const by=y0+ph-P-52,bx=wide?sx:x0+P,W=wide?sw:pw-P*2,iw=Math.min(64,W*0.17),bw=(W-36-iw*2)/2;
    btn('retry',bx,by,bw,52,'RETRY',true);btn('menu',bx+bw+12,by,bw,52,'MENU',false);
    const sm=R.shareMsg&&performance.now()-R.shareAt<2500;ibtn('share',bx+(bw+12)*2,by,iw,52,sm?'check':'share',sm?R.shareMsg:'SHARE',sm);
    ibtn('board',bx+(bw+12)*2+iw+12,by,iw,52,'rank','RANKING');
    if(wide)label('SPACE · RETRY    ESC · MENU',x0+P,by+26,9,ink(0.35))}
  g.restore();g.globalAlpha=1;
}
function drawPause(){
  g.fillStyle=paper(0.8);g.fillRect(0,0,VW,viewH);
  const w=Math.min(480,VW-40),h=250,x=VW/2-w/2,y=viewH/2-h/2;
  box(x,y,w,h,0.7,0.18,14);
  label('PAUSED · '+track.name.toUpperCase(),x+24,y+30,10,ink(0.5));hline(x+24,x+w-24,y+48,0.2);
  headline('PAUSED',VW/2,y+108,64,1,2,w-48);
  const bw=(w-48-52-24)/2;btn('resume',x+24,y+h-80,bw,52,'RESUME',true);btn('menu',x+36+bw,y+h-80,bw,52,'MENU',false);ibtn('settings',x+w-24-52,y+h-80,52,52,'settings','SETTINGS');
  label('SPACE · RESUME    ESC · MENU',VW/2,y+h+24,9,ink(0.35),'center');
}

// ---------- frame ----------
function draw(){
  buttons=[];const R=state==='menu'?demo:run;
  g.setTransform(1,0,0,1,0,0);g.fillStyle=PAPER_HEX;g.fillRect(0,0,cv.width,cv.height);
  const sh=cfg.shake?(state==='play'?Math.min(fx.shake,12):fx.shake):0,ox=(Math.random()-0.5)*sh,oy=(Math.random()-0.5)*sh,z=1+R.pulse*0.008+fft.bass*0.006+fx.zoom+(fx.bgPunch||0)*0.03;
  g.setTransform(S*z,0,0,S*z,ox*S+(1-z)*cv.width/2,oy*S+(1-z)*cv.height/2);
  drawBG(R);
  g.setTransform(S,0,0,S,ox*S,oy*S);
  drawMode(R);drawEnts(R);if(state!=='over')drawPlayer(R);drawFX();
  postWorld(R);if(state==='play')txWorld(R);
  g.setTransform(S,0,0,S,0,0);
  drawOverlays(R);
  if(state==='play'||state==='over')drawHUD(R);
  if(!(state==='play'&&paused))drawBanner();
  if(fx.flash>0&&cfg.flash){g.fillStyle=ink(fx.flash*0.3);g.fillRect(0,0,VW,viewH)}
  // emphasis by inversion: the whole frame flips during overdrive, on a hit and on a drop
  if(cfg.flash&&state==='play'&&!paused&&!overlay&&(R.beat<R.odUntil||fx.hurt>0.88))invert();
  if(state==='menu')drawMenu();if(state==='over')drawOver();if(state==='play'&&paused&&!overlay)drawPause();
  g.setTransform(S,0,0,S,0,0);postScreen();
  g.setTransform(S,0,0,S,0,0);if(overlay)drawOverlayScreen();drawToasts();
  if(fx.glitch>0&&cfg.flash){g.setTransform(1,0,0,1,0,0);for(let i=0;i<8;i++){const h=Math.random()*cv.height*0.08,y=Math.random()*cv.height,dx=(Math.random()-0.5)*90*fx.glitch*DPR;g.drawImage(cv,0,y,cv.width,h,dx,y,cv.width,h)}}
}
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(frame)}
