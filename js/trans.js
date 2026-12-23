// Pulsar - signature section transitions. Every track has two (see TRACK_TX in tracks.js):
// one into each drop and one into the breakdown. They run on the finished world image (before the HUD),
// timed in beats against the section boundary, so they land exactly on the music.
'use strict';
// window of each effect in beats relative to the boundary [from, to]
const TX_WIN={tunnel:[-1,0.35],zoomout:[0,1.6],flip:[-0.5,0.5],spin:[-0.5,0.75],shatter:[-0.25,0.9],stutter:[-1,0.1],
  rewind:[-1,0.2],pixel:[-1,0.6],strobe:[-1,0],stretch:[-0.25,1.3],wave:[-0.75,0.75],mirror:[-0.5,0.6],
  crt:[-0.5,0.7],iris:[-0.75,0.6],slice:[-0.75,0.5],fall:[-0.5,0.9],echo:[-1,0.75],warp:[-0.75,0.8]};
const TX_NAME={tunnel:'TUNNEL',zoomout:'PULL BACK',flip:'FLIP',spin:'SPIN',shatter:'SHATTER',stutter:'STUTTER',rewind:'REWIND',
  pixel:'PIXEL',strobe:'STROBE',stretch:'STRETCH',wave:'WAVE',mirror:'MIRROR',
  crt:'POWER CUT',iris:'IRIS',slice:'SLICE',fall:'FREE FALL',echo:'ECHO',warp:'WARP'};
const txBuf={full:null,snap:null,small:null,slot:-1};
function txBuffers(){
  const w=cv.width,h=cv.height,mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  if(!txBuf.full||txBuf.full.width!==w||txBuf.full.height!==h){txBuf.full=mk();txBuf.snap=mk();txBuf.small=document.createElement('canvas')}
}
// the transition that leads into the section starting at phase p (null for verses and the intro)
function txFor(p){const s=secOf(p);return !track.tx?null:DROP[s]?track.tx[0]:s==='break'?track.tx[1]:null}
// called once per beat from the game loop: arm the transition two beats ahead of the boundary
function txArm(R,k){
  if(R.demo||R.tut||k%PB!==PB-2)return;
  const p=phaseOf(k)+1,kind=txFor(p);if(kind)R.trans={kind,at:p*PB,shards:null};
}
const easeIO=u=>u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,easeO=u=>1-Math.pow(1-clamp(u,0,1),3);
function txWorld(R){
  const X=R&&R.trans;if(!X)return;
  const k=R.beat-X.at,W=TX_WIN[X.kind];
  if(k>W[1]){R.trans=null;return}
  if(k<W[0]||cfg.fx<1)return;
  txBuffers();
  const w=cv.width,h=cv.height,F=txBuf.full,cx=w/2,cy=h/2;
  g.save();g.setTransform(1,0,0,1,0,0);
  const grab=c=>{const x=c.getContext('2d');x.globalCompositeOperation='copy';x.drawImage(cv,0,0)};
  const clear=()=>{g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle=PAPER_HEX;g.fillRect(0,0,w,h)};
  const scaled=(sx,sy,rot=0,a=1)=>{g.save();g.globalAlpha=a;g.translate(cx,cy);if(rot)g.rotate(rot);g.scale(sx,sy);g.drawImage(F,-cx,-cy);g.restore()};
  switch(X.kind){
    case 'tunnel':{ // accelerate into the screen with nested copies, then a zoom-blur burst on the drop
      grab(F);clear();
      if(k<0){const e=(k+1)*(k+1),s=1+0.9*e;scaled(s,s,e*0.15);
        for(let i=1;i<4;i++){const si=s*Math.pow(0.55,i);scaled(si,si,e*0.15*(i+1),0.55/i)}}
      else{const u=1-k/0.35;scaled(1,1);g.globalCompositeOperation='lighter';for(let i=1;i<4;i++)scaled(1+u*0.12*i,1+u*0.12*i,0,0.25*u)}
      break}
    case 'zoomout':{ // the camera snaps far back (a wall of screens), then glides home
      grab(F);clear();
      const e=k<0.08?k/0.08:1-easeO((k-0.08)/1.52),s=1-0.5*e;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const c=!dx&&!dy;
        g.save();g.globalAlpha=c?1:0.22*e;g.translate(cx+dx*w*s*1.04,cy+dy*h*s*1.04);g.scale(s,s);g.drawImage(F,-cx,-cy);g.restore()}
      if(e>0.02){g.strokeStyle=INK_HEX;g.globalAlpha=e;g.lineWidth=2*DPR;const fw=w*s,fh=h*s;g.strokeRect(cx-fw/2,cy-fh/2,fw,fh);
        const t=14*DPR;g.lineWidth=3*DPR;for(const[ax,ay]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const px=cx+ax*(fw/2+6*DPR),py=cy+ay*(fh/2+6*DPR);g.beginPath();g.moveTo(px,py-ay*t);g.lineTo(px,py);g.lineTo(px-ax*t,py);g.stroke()}}
      break}
    case 'flip':{ // the screen turns over like a card on the boundary
      grab(F);clear();const sy=Math.abs(Math.cos(Math.PI*(k+0.5)));
      scaled(1,Math.max(0.015,sy));
      g.fillStyle=PAPER_HEX;g.globalAlpha=(1-sy)*0.5;g.fillRect(0,cy-h*sy/2,w,h*sy);
      if(sy<0.25){g.globalAlpha=1-sy*4;g.fillStyle=INK_HEX;g.fillRect(0,cy-DPR,w,2*DPR)}
      break}
    case 'spin':{ // one full turn, shrinking a little at the middle
      grab(F);clear();const u=clamp((k+0.5)/1.25,0,1),s=1-0.28*Math.sin(Math.PI*u);
      scaled(s,s,easeIO(u)*TAU);
      break}
    case 'shatter':{ // the last frame of the old section breaks into shards that fly off
      if(k<0){grab(txBuf.snap);break}
      if(!X.shards){const r=mulberry(X.at*31+7),cols=5,rows=4,pts=[];
        for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const edge=!i||!j||i===cols||j===rows;pts.push([i/cols*w+(edge?0:(r()-0.5)*w/cols*0.7),j/rows*h+(edge?0:(r()-0.5)*h/rows*0.7)])}
        X.shards=[];const P=(i,j)=>pts[j*(cols+1)+i];
        for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],d=r()<0.5;
          for(const tri of d?[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]:[[q[0],q[1],q[3]],[q[1],q[2],q[3]]]){
            const mx=(tri[0][0]+tri[1][0]+tri[2][0])/3,my=(tri[0][1]+tri[1][1]+tri[2][1])/3;X.shards.push({tri,mx,my,sp:0.6+r()*0.9,rot:(r()-0.5)*3})}}}
      const u=k/0.9;
      for(const S of X.shards){const dx=S.mx-cx,dy=S.my-cy,d=Math.hypot(dx,dy)||1,m=u*u*S.sp*Math.hypot(w,h)*0.6;
        g.save();g.globalAlpha=1-u;g.translate(S.mx+dx/d*m,S.my+dy/d*m+u*u*h*0.3);g.rotate(S.rot*u);g.translate(-S.mx,-S.my);
        g.beginPath();g.moveTo(...S.tri[0]);g.lineTo(...S.tri[1]);g.lineTo(...S.tri[2]);g.closePath();g.save();g.clip();g.drawImage(txBuf.snap,0,0);g.restore();
        g.strokeStyle=INK_HEX;g.lineWidth=1.5*DPR;g.stroke();g.restore()}
      break}
    case 'stutter':{ // the picture sticks and repeats in 16ths, faster on the last eighth
      const q=k<-0.5?4:8,slot=Math.floor((k+1)*q)+(q===8?100:0);
      if(slot!==txBuf.slot){txBuf.slot=slot;grab(txBuf.snap)}
      if(k<0&&slot%2===1){const j=(Math.sin(slot*12.9)*0.5)*w*0.03;g.globalAlpha=1;g.drawImage(txBuf.snap,j,0);
        for(let i=0;i<6;i++){const y=((slot*37+i*97)%100)/100*h,hh=h*0.03;g.drawImage(txBuf.snap,0,y,w,hh,(i%2?1:-1)*w*0.05,y,w,hh)}}
      break}
    case 'rewind':{ // VHS rewind: rolling picture, sheared bands, tracking streaks, on-screen display
      grab(F);clear();const it=k<0?1:1-k/0.2,yo=((k+1)*3%1)*h*it;
      const n=12,bh=h/n;
      for(let i=0;i<n;i++){const xo=Math.sin(i*1.7+k*40)*w*0.07*it,y=i*bh;
        for(const o of[-h,0]){const sy=(y-yo-o+h*2)%h;g.drawImage(F,0,sy,w,Math.min(bh,h-sy),xo,y,w,Math.min(bh,h-sy))}}
      g.fillStyle=INK_HEX;for(let i=0;i<7;i++){const y=((i*131+Math.floor(k*24)*53)%997)/997*h;g.globalAlpha=0.35+0.4*((i*7)%3)/2;g.fillRect(0,y,w,(1+i%3)*DPR)}
      g.globalAlpha=it;g.setTransform(S,0,0,S,0,0);const tc=Math.max(0,(X.at-R.beat)*SPB*60);
      headline('◀◀',90,viewH*0.5,90,it,2);label('REWIND',40,viewH-120,14,ink(),'left');label('SP  -'+String(Math.floor(tc/60)).padStart(2,'0')+':'+String(Math.floor(tc%60)).padStart(2,'0')+':'+String(Math.floor(tc*30%30)).padStart(2,'0'),40,viewH-96,11,ink(0.8),'left');
      break}
    case 'pixel':{ // resolution collapses into big blocks, then resolves on the boundary
      grab(F);const f=Math.max(1,Math.round(k<0?2+(k+1)*(k+1)*30:32*(1-k/0.6))),sw=Math.max(1,Math.round(w/f)),sh=Math.max(1,Math.round(h/f)),sm=txBuf.small;
      if(sm.width!==sw||sm.height!==sh){sm.width=sw;sm.height=sh}
      const sx=sm.getContext('2d');sx.imageSmoothingEnabled=true;sx.globalCompositeOperation='copy';sx.drawImage(F,0,0,sw,sh);
      clear();g.imageSmoothingEnabled=false;g.drawImage(sm,0,0,w,h);g.imageSmoothingEnabled=true;
      break}
    case 'strobe':{ // eighth-note strobe on the last beat (dims instead of inverting when flashes are off)
      const slot=Math.floor((k+1)*8);if(slot%2===0){g.setTransform(S,0,0,S,0,0);if(cfg.flash)invert();else{g.fillStyle=paper(0.5);g.fillRect(0,0,VW,viewH)}}
      break}
    case 'stretch':{ // squash before the boundary, then a springy bounce
      grab(F);clear();const sx=k<0?1-0.16*((k+0.25)/0.25):1+0.35*Math.exp(-4*k)*Math.cos(11*k);
      scaled(sx,1/sx);
      break}
    case 'wave':{ // the picture ripples like water, strongest on the boundary
      grab(F);clear();const amp=Math.pow(1-Math.abs(k)/0.75,1.5)*w*0.04,n=60,sh=h/n;
      for(let i=0;i<n;i++){const y=i*sh;g.drawImage(F,0,y,w,sh+1,Math.sin(i/n*TAU*3+k*8)*amp,y,w,sh+1)}
      break}
    case 'crt':{ // an old tube switches off (picture -> line -> dot) and back on
      grab(F);clear();
      if(k<0){const u=(k+0.5)/0.5,sy=Math.max(0.006,1-easeO(u/0.6)),sx=u<0.6?1:Math.max(0.01,1-easeO((u-0.6)/0.4));
        scaled(sx,sy);g.globalAlpha=u;g.fillStyle=INK_HEX;g.fillRect(cx-w*sx/2,cy-Math.max(1.5*DPR,h*sy/2),w*sx,Math.max(3*DPR,h*sy))}
      else{const u=easeO(k/0.7);scaled(Math.min(1,0.3+u*1.4),Math.max(0.006,u));g.globalAlpha=Math.max(0,1-k/0.35)*0.7;g.fillStyle=INK_HEX;g.fillRect(0,cy-h*u/2,w,h*u)}
      break}
    case 'iris':{ // a camera iris closes to a point, then snaps open
      grab(F);clear();const D=Math.hypot(w,h)/2,u=k<0?1-easeIO((k+0.75)/0.75):easeO(k/0.6),r=Math.max(3*DPR,D*u);
      const blade=q=>{g.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU+u*1.6;g.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}g.closePath()};
      g.save();blade(r*1.09);g.clip();g.drawImage(F,0,0);g.restore();
      g.strokeStyle=INK_HEX;g.lineWidth=3*DPR;blade(r*1.09);g.stroke();g.globalAlpha=0.35;g.lineWidth=DPR;blade(r*1.09+14*DPR);g.stroke();
      break}
    case 'slice':{ // vertical strips slide a full screen, neighbours in opposite directions
      grab(F);clear();const n=10,sw=w/n;
      for(let i=0;i<n;i++){const d=Math.abs(i-(n-1)/2)/n*0.5,u=easeIO(clamp((k+0.75-d*0.6)/(1.25-0.15),0,1)),y=(i%2?1:-1)*u*h,x=Math.round(i*sw),x2=Math.round((i+1)*sw);
        g.drawImage(F,x,0,x2-x,h,x,y,x2-x,h);g.drawImage(F,x,0,x2-x,h,x,y-Math.sign(y||1)*h,x2-x,h);
        if(u>0&&u<1){g.fillStyle=INK_HEX;g.fillRect(x,y>0?y:y+h,x2-x,2*DPR)}}
      break}
    case 'fall':{ // the screen comes off its hinge and drops; the next one lands from above and bounces
      grab(F);clear();
      if(k<0){const u=(k+0.5)/0.5;g.save();g.translate(0,u*u*h*1.25);g.rotate(0.22*u*u);g.drawImage(F,0,0);g.strokeStyle=INK_HEX;g.lineWidth=2*DPR;g.strokeRect(0,0,w,h);g.restore()}
      else{const u=k/0.9,y=u<0.35?-h*(1-(u/0.35)**2):-h*0.09*Math.abs(Math.sin((u-0.35)/0.65*TAU))*(1-(u-0.35)/0.65);
        g.drawImage(F,0,y);g.fillStyle=INK_HEX;g.fillRect(0,y+h-2*DPR,w,2*DPR)}
      break}
    case 'echo':{ // ghost images split apart, then slam together on the boundary
      grab(F);const u=k<0?Math.sin((k+1)*Math.PI*0.5)*(1-Math.pow(k+1,6)):0,o=k<0?u*w*0.16:Math.exp(-6*k)*w*0.05;
      g.globalCompositeOperation='lighter';
      for(let i=1;i<=3;i++)for(const s of[-1,1]){g.globalAlpha=0.3/i*Math.min(1,o/(w*0.01));g.drawImage(F,s*o*i/2,Math.sin(i*2+k*6)*o*0.15)}
      break}
    case 'warp':{ // rings of the picture twist around the centre and unwind
      grab(F);const m=Math.pow(k<0?1+k/0.75:1-k/0.8,2),n=9,D=Math.hypot(w,h)/2;
      for(let i=n;i>0;i--){const r=D*i/n;g.save();g.beginPath();g.arc(cx,cy,r,0,TAU);g.clip();g.translate(cx,cy);g.rotate(m*2.6*Math.pow(1-(i-1)/n,1.5));g.drawImage(F,-cx,-cy);g.restore();
        g.globalAlpha=m*0.4;g.strokeStyle=INK_HEX;g.lineWidth=DPR;g.beginPath();g.arc(cx,cy,r,0,TAU);g.stroke();g.globalAlpha=1}
      break}
    case 'mirror':{ // kaleidoscope: the left half folds onto the right (and the top onto the bottom at the peak)
      const m=clamp(1-Math.abs(k-0.05)/0.55,0,1);grab(F);
      g.globalAlpha=m;g.save();g.translate(w,0);g.scale(-1,1);g.drawImage(F,0,0,w/2,h,0,0,w/2,h);g.restore();
      if(m>0.7){grab(F);g.globalAlpha=(m-0.7)/0.3;g.save();g.translate(0,h);g.scale(1,-1);g.drawImage(F,0,0,w,h/2,0,0,w,h/2);g.restore()}
      g.globalAlpha=m*0.8;g.fillStyle=INK_HEX;g.fillRect(cx-DPR,0,2*DPR,h);
      break}
  }
  g.restore();g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
