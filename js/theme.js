// Pulsar - SIGNAL theme: monochrome palette, type and the UI primitives every screen is built from.
// Rules: one ink on one paper. Hazards are solid ink, rewards are outlines, warnings are hatched,
// emphasis is inversion (ink block, paper text). No hue anywhere.
'use strict';
const INK='236,234,228',PAPER='9,9,9';
const ink=(a=1)=>`rgba(${INK},${a})`,paper=(a=1)=>`rgba(${PAPER},${a})`;
const INK_HEX='#eceae4',PAPER_HEX='#090909';
// legacy colour calls resolve to a grey of the same lightness; the hue argument is ignored
const greyOf=l=>{const v=clamp(l/92,0,1);return`${Math.round(236*v)},${Math.round(234*v)},${Math.round(228*v)}`};
const hsl=(h,s,l,a=1)=>`rgba(${greyOf(l)},${a})`;
const hslRgb=(h,s,l)=>greyOf(l);

// ---------- type: Syne for display, JetBrains Mono for numbers, labels and body ----------
const FD=s=>`800 ${Math.round(s)}px "Syne","Helvetica Neue",Arial,sans-serif`;
const FM=(s,w=500)=>`${w} ${Math.round(s)}px "JetBrains Mono",ui-monospace,Menlo,monospace`;
const FU=(s,w=400)=>FM(s,w>=600?500:400);
const FL=s=>FM(s,500);
const LS=0.18; // letter spacing for FL labels (em)
const spacing=e=>{if('letterSpacing' in g)g.letterSpacing=e?e+'em':'0px'};
// shrink a font until txt fits maxW; returns the size used
function fitFont(txt,font,size,maxW){g.font=font(size);const w=g.measureText(txt).width;if(w>maxW){size=size*maxW/w;g.font=font(size)}return size}

// ---------- text ----------
function centerText(txt,x,y,size,color,font=FD,maxW){
  const lab=font===FL;if(lab)spacing(LS);
  if(maxW)size=fitFont(txt,font,size,maxW);else g.font=font(size);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
  const ox=lab?size*LS/2:0;
  if(size>=18){g.save();g.shadowColor=paper(0.8);g.shadowBlur=size*0.4;g.fillText(txt,x+ox,y);g.restore()}
  else g.fillText(txt,x+ox,y);
  if(lab)spacing(0);
}
function label(txt,x,y,size,color=ink(0.5),align='left'){spacing(LS);g.font=FL(size);g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(txt,align==='right'?x+size*LS:align==='center'?x+size*LS/2:x,y);spacing(0)}
// display headline: solid ink face with hairline echoes trailing below (they open up on the beat)
function headline(txt,x,y,size,a=1,echo=4,maxW,align='center'){
  if(maxW)size=fitFont(txt,FD,size,maxW);else g.font=FD(size);
  g.textAlign=align;g.textBaseline='middle';g.lineWidth=1;
  for(let i=3;i>=1;i--){g.strokeStyle=ink(a*(0.5-i*0.12));g.strokeText(txt,x,y+i*echo)}
  g.fillStyle=ink(a);g.fillText(txt,x,y);
  return size;
}
const chroma=(txt,x,y,size,a=1,sp=4,maxW)=>headline(txt,x,y,size,a,2+sp*0.6,maxW);
// inverted tag: ink block with paper text
function tag(txt,x,y,size,align='left'){
  spacing(LS);g.font=FL(size);const w=g.measureText(txt).width+size*1.2,h=size*1.9,x0=align==='center'?x-w/2:align==='right'?x-w:x;
  g.fillStyle=ink();g.fillRect(x0,y-h/2,w,h);g.fillStyle=paper();g.textAlign='left';g.textBaseline='middle';g.fillText(txt,x0+size*0.6+size*LS/2,y+0.5);spacing(0);return w;
}

// ---------- surfaces ----------
// hairline box with solid corner brackets
function box(x,y,w,h,fill=0.55,line=0.16,corner=10){
  if(fill>0){g.fillStyle=paper(fill);g.fillRect(x,y,w,h)}
  g.strokeStyle=ink(line);g.lineWidth=1;g.strokeRect(x+0.5,y+0.5,w-1,h-1);
  if(corner>0){g.strokeStyle=ink(0.9);g.lineWidth=2;g.beginPath();
    for(const [cx,cy,dx,dy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){g.moveTo(cx+dx*corner,cy+dy);g.lineTo(cx+dx,cy+dy);g.lineTo(cx+dx,cy+dy*corner)}
    g.stroke()}
}
const panel=(x,y,w,h,r,a=0.55)=>box(x,y,w,h,a);
function hline(x1,x2,y,a=0.16){g.fillStyle=ink(a);g.fillRect(x1,Math.round(y),x2-x1,1)}
function vline(x,y1,y2,a=0.16){g.fillStyle=ink(a);g.fillRect(Math.round(x),y1,1,y2-y1)}
function cross(x,y,s=5,a=0.5){g.fillStyle=ink(a);g.fillRect(x-s,y,s*2+1,1);g.fillRect(x,y-s,1,s*2+1)}
// rectangular buttons: primary is an ink block, secondary a hairline; hover inverts
function btn(id,x,y,w,h,text,primary,hover){
  buttons.push({id,x,y,w,h});
  const hv=hover??(input.mouse&&input.px!=null&&input.px>=x&&input.px<=x+w&&input.py>=y&&input.py<=y+h);
  const solid=primary?!hv:hv;
  if(solid){g.fillStyle=ink();g.fillRect(x,y,w,h)}else{g.fillStyle=paper(0.6);g.fillRect(x,y,w,h);g.strokeStyle=ink(primary||hv?0.9:0.35);g.lineWidth=1;g.strokeRect(x+0.5,y+0.5,w-1,h-1)}
  const col=solid?paper():ink();
  if(text.length===1){centerText(text,x+w/2,y+h/2,h*0.42,col,s=>FM(s,400));return}
  const fs=Math.min(13,h*0.25);
  if(primary&&w>=120){label(text,x+18,y+h/2+0.5,fs,col);g.font=FM(fs+3,400);g.textAlign='right';g.fillStyle=col;g.fillText('→',x+w-16-(hv?0:4),y+h/2)}
  else{spacing(LS);const sz=fitFont(text,FL,fs,w-20);g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(text,x+w/2+sz*LS/2,y+h/2+0.5);spacing(0)}
}

// ---------- line icons (drawn, not font glyphs) ----------
function icon(name,cx,cy,s,col){
  g.save();g.translate(cx,cy);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.6;g.lineCap='round';g.lineJoin='round';const r=s/2;
  g.beginPath();
  if(name==='settings'){ // gear: 8 teeth around a ring
    for(let i=0;i<8;i++){const a=i*Math.PI/4;g.save();g.rotate(a);g.fillRect(-r*0.16,-r*0.98,r*0.32,r*0.3);g.restore()}
    g.arc(0,0,r*0.7,0,TAU);g.moveTo(r*0.28,0);g.arc(0,0,r*0.28,0,TAU);g.stroke()}
  else if(name==='progress'){ // three rising bars on a baseline
    const w=r*0.42;[[-r*0.75,0.45],[-w/2,0.75],[r*0.75-w,1.1]].forEach(([x,h])=>g.rect(x,r*0.8-r*h*1.25,w,r*h*1.25));g.stroke();
    g.beginPath();g.moveTo(-r,r*0.8);g.lineTo(r,r*0.8);g.stroke()}
  else if(name==='tutorial'){ // question mark in a circle
    g.arc(0,0,r*0.95,0,TAU);g.stroke();g.beginPath();g.arc(0,-r*0.25,r*0.3,Math.PI*1.05,Math.PI*0.45);g.lineTo(0,r*0.2);g.stroke();
    g.fillRect(-1,r*0.45,2,2.4)}
  else if(name==='sound'||name==='mute'){ // speaker, with waves or a cross
    g.moveTo(-r*0.9,-r*0.3);g.lineTo(-r*0.45,-r*0.3);g.lineTo(0,-r*0.8);g.lineTo(0,r*0.8);g.lineTo(-r*0.45,r*0.3);g.lineTo(-r*0.9,r*0.3);g.closePath();g.stroke();
    g.beginPath();if(name==='sound'){g.arc(0,0,r*0.45,-0.8,0.8);g.moveTo(Math.cos(-0.8)*r*0.85,Math.sin(-0.8)*r*0.85);g.arc(0,0,r*0.85,-0.8,0.8)}
    else{g.moveTo(r*0.3,-r*0.35);g.lineTo(r,r*0.35);g.moveTo(r,-r*0.35);g.lineTo(r*0.3,r*0.35)}g.stroke()}
  else if(name==='share'){ // tray with an arrow leaving it
    g.moveTo(-r*0.4,-r*0.15);g.lineTo(-r*0.8,-r*0.15);g.lineTo(-r*0.8,r*0.9);g.lineTo(r*0.8,r*0.9);g.lineTo(r*0.8,-r*0.15);g.lineTo(r*0.4,-r*0.15);
    g.moveTo(0,r*0.4);g.lineTo(0,-r);g.moveTo(-r*0.38,-r*0.62);g.lineTo(0,-r);g.lineTo(r*0.38,-r*0.62);g.stroke()}
  else if(name==='rank'){ // podium: three steps, the tallest in the middle, with a star above
    g.rect(-r*0.95,r*0.15,r*0.62,r*0.75);g.rect(-r*0.33,-r*0.25,r*0.66,r*1.15);g.rect(r*0.33,r*0.4,r*0.62,r*0.5);g.stroke();
    g.beginPath();g.arc(0,-r*0.62,r*0.16,0,TAU);g.fill()}
  else if(name==='check'){g.moveTo(-r*0.7,0);g.lineTo(-r*0.15,r*0.55);g.lineTo(r*0.75,-r*0.5);g.stroke()}
  g.restore();
}
// square icon button; the tip label appears under it on hover (and while `tipOn` is set)
function ibtn(id,x,y,w,h,name,tip,tipOn){
  buttons.push({id,x,y,w,h});
  const hv=input.mouse&&input.px!=null&&input.px>=x&&input.px<=x+w&&input.py>=y&&input.py<=y+h;
  if(hv){g.fillStyle=ink();g.fillRect(x,y,w,h)}else{g.fillStyle=paper(0.6);g.fillRect(x,y,w,h);g.strokeStyle=ink(0.35);g.lineWidth=1;g.strokeRect(x+0.5,y+0.5,w-1,h-1)}
  icon(name,x+w/2,y+h/2,Math.min(22,h*0.5),hv?paper():ink(0.9));
  if(tip&&(hv||tipOn))label(tip,x+w/2,y+h+12,8,ink(0.6),'center');
}

// ---------- textures ----------
const tex={};
// 45° hatching used for every warning surface
function hatch(a=0.4,gap=7){a=Math.round(a*10)/10;const k='h'+a+gap;if(tex[k])return tex[k];const c=document.createElement('canvas');c.width=c.height=gap;const x=c.getContext('2d');
  x.strokeStyle=`rgba(${INK},${a})`;x.lineWidth=1.5;x.beginPath();x.moveTo(-1,gap+1);x.lineTo(gap+1,-1);x.moveTo(-1,1);x.lineTo(1,-1);x.moveTo(gap-1,gap+1);x.lineTo(gap+1,gap-1);x.stroke();return tex[k]=g.createPattern(c,'repeat')}
// film grain, drawn at a random offset every frame
let grainCv=null;
function grain(a){
  if(!grainCv){grainCv=document.createElement('canvas');grainCv.width=grainCv.height=160;const x=grainCv.getContext('2d'),d=x.createImageData(160,160);
    for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=Math.random()<0.5?255:0}x.putImageData(d,0,0)}
  g.save();g.globalAlpha=a;g.globalCompositeOperation='source-over';const ox=-Math.random()*160,oy=-Math.random()*160;
  for(let x=ox;x<VW;x+=160)for(let y=oy;y<viewH;y+=160)g.drawImage(grainCv,x,y);g.restore();
}
// oscilloscope line from the live spectrum
function scope(x,y,w,h,a=0.8,n=64){
  g.strokeStyle=ink(a);g.lineWidth=1.25;g.beginPath();const t=performance.now()/1000;
  for(let i=0;i<=n;i++){const v=freq[2+Math.floor(i/n*70)]/255,e=Math.sin(i/n*Math.PI),yy=y+Math.sin(i*0.9+t*9)*v*h*e;i?g.lineTo(x+i/n*w,yy):g.moveTo(x,yy)}
  g.stroke();
}
// whole-frame inversion (overdrive, hits, drops)
function invert(a=1){g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='difference';g.fillStyle=`rgba(255,255,255,${a})`;g.fillRect(0,0,cv.width,cv.height);g.restore()}
