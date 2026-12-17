// Pulsar - post effects and screen transitions (SIGNAL theme)
//  bleed   : the frame is blurred down and added back, so ink glows into the paper (breathes with the bass)
//  echo    : the previous frame is zoomed and laid over the new one, leaving trails that stream outward
//  ripples : expanding rings that invert whatever they pass over
//  wipes   : blinds / iris / shutter / slice transitions between screens
'use strict';
const post={bleed:0,echo:0,ripples:[],wipe:null,sm:null,tiny:null,prev:null};
function postBuffers(){
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c};
  const w=cv.width,h=cv.height;
  if(!post.sm||post.sm.width!==Math.round(w/4)||post.sm.height!==Math.round(h/4)){
    post.sm=mk(Math.round(w/4),Math.round(h/4));post.tiny=mk(Math.round(w/16),Math.round(h/16));post.prev=mk(Math.round(w/4),Math.round(h/4));post.hasPrev=false;
  }
}
// an inversion wave from (x,y): r grows to max over dur seconds, band thickness th
function ripple(x,y,max,dur=0.5,th=40,delay=0){if(!cfg.flash||cfg.fx<1)return;if(post.ripples.length<12)post.ripples.push({x,y,max,dur,th,t:-delay})}
function wipe(kind,dur=0.55){post.wipe={kind,t:0,dur}}
function updatePost(dt){
  for(const r of post.ripples)r.t+=dt;post.ripples=post.ripples.filter(r=>r.t<r.dur);
  if(post.wipe){post.wipe.t+=dt;if(post.wipe.t>=post.wipe.dur)post.wipe=null}
}
// world-space post: echo + bleed, applied after the world is drawn and before the HUD.
// The full-res frame is read once (down to 1/4); everything else works on small buffers.
// Quality drops automatically when frames get slow: 2 = all, 1 = bleed only, 0 = off.
post.q=2;post.slow=0;post.fast=0;
function postQuality(dt){
  if(dt>1/42){post.slow+=dt;post.fast=0}else{post.fast+=dt;post.slow=Math.max(0,post.slow-dt*0.5)}
  if(post.slow>1.5&&post.q>0){post.q--;post.slow=0}
  if(post.fast>12&&post.q<2){post.q++;post.fast=0}
}
function postWorld(R){
  const q=Math.min(post.q,cfg.fx);if(q<=0)return;
  postBuffers();
  const od=R&&R.beat<R.odUntil,w=cv.width,h=cv.height;
  const sx=post.sm.getContext('2d'),tx=post.tiny.getContext('2d'),px=post.prev.getContext('2d');
  sx.globalCompositeOperation='copy';sx.drawImage(cv,0,0,post.sm.width,post.sm.height);
  g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.imageSmoothingEnabled=true;
  // echo trails: last frame's small copy, zoomed out from the centre (decays, alpha < 0.4)
  const echo=q>=2?clamp((od?0.55:0)+fx.portal*0.6+fx.zoom*5+(state==='menu'?0.12+fft.bass*0.2:fft.bass*0.12),0,0.75):0;
  if(echo>0.02&&post.hasPrev){const z=1.03+echo*0.03;g.globalAlpha=echo*0.5;g.drawImage(post.prev,w*(1-z)/2,h*(1-z)/2,w*z,h*z)}
  // bleed: the quarter and sixteenth copies added back (a wide soft glow that breathes with the bass)
  const bleed=clamp(0.22+fft.bass*0.3+(R?R.pulse:0)*0.2+fx.flash*0.3+(od?0.2:0),0,0.8);
  tx.globalCompositeOperation='copy';tx.drawImage(post.sm,0,0,post.tiny.width,post.tiny.height);
  g.globalAlpha=bleed*0.4;g.drawImage(post.sm,0,0,w,h);
  g.globalAlpha=bleed*0.6;g.drawImage(post.tiny,0,0,w,h);
  g.restore();
  // next frame's echo source: this frame (small) plus a fading copy of the previous echo
  if(q>=2){px.globalCompositeOperation='source-over';px.globalAlpha=0.5;px.drawImage(post.sm,0,0);post.hasPrev=true}
}
// screen-space post: inversion ripples and wipes (virtual coordinates)
function postScreen(){
  if(post.ripples.length){
    g.save();g.globalCompositeOperation='difference';g.fillStyle='#fff';
    for(const r of post.ripples){if(r.t<0)continue;const k=r.t/r.dur,e=1-Math.pow(1-k,3),rr=r.max*e,th=r.th*(1-k*0.7);
      g.globalAlpha=1-k*k;g.beginPath();g.arc(r.x,r.y,rr+th/2,0,TAU);g.arc(r.x,r.y,Math.max(0,rr-th/2),0,TAU,true);g.fill()}
    g.restore();
  }
  const W=post.wipe;if(!W)return;
  const k=W.t/W.dur,ease=x=>x<0?0:x>1?1:1-Math.pow(1-x,3);
  g.save();g.fillStyle=INK_HEX;
  if(W.kind==='blinds'){ // bands peel open one after another, each with a hairline left behind
    const n=12,bh=viewH/n;
    for(let i=0;i<n;i++){const c=1-ease((k-i*0.035)/0.55),hh=bh*c;g.fillRect(0,i*bh+(bh-hh)/2,VW,hh);if(c>0&&c<1){g.fillStyle=ink(0.5*c);g.fillRect(0,i*bh+bh/2,VW,1);g.fillStyle=INK_HEX}}
  }else if(W.kind==='iris'){ // ink everywhere except a circle that opens from the centre
    const r=ease(k)*Math.hypot(VW,viewH)*0.6;g.beginPath();g.rect(0,0,VW,viewH);g.arc(VW/2,viewH/2,r,0,TAU,true);g.fill('evenodd');
    g.strokeStyle=PAPER_HEX;g.lineWidth=2;g.beginPath();g.arc(VW/2,viewH/2,r+10,0,TAU);g.stroke();
  }else if(W.kind==='shutter'){ // two plates slam shut, hold, then part
    const c=k<0.18?ease(k/0.18):k<0.32?1:1-ease((k-0.32)/0.68),hh=viewH/2*c;
    g.fillRect(0,0,VW,hh);g.fillRect(0,viewH-hh,VW,hh);
    if(c>0.02){g.fillStyle=PAPER_HEX;g.fillRect(0,hh-2,VW,2);g.fillRect(0,viewH-hh,VW,2)}
  }else if(W.kind==='slice'){ // slanted ink slices sweep off to the left, staggered
    const n=9,sw=VW/n*1.6;
    for(let i=0;i<n;i++){const c=ease((k-i*0.03)/0.6),x=i*VW/n-c*(VW+sw*2);g.beginPath();g.moveTo(x,0);g.lineTo(x+sw,0);g.lineTo(x+sw-viewH*0.35,viewH);g.lineTo(x-viewH*0.35,viewH);g.closePath();g.fill()}
  }
  g.restore();
}
