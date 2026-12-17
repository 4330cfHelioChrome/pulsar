// Pulsar - canvas, utilities, constants
'use strict';
// ---------- canvas / view ----------
const cv=document.getElementById('c'),g=cv.getContext('2d');
const VH=720,MINW=960;
let VW=1280,viewH=720,S=1,DPR=1;
function resize(){
  DPR=Math.min(2,window.devicePixelRatio||1);
  const w=innerWidth,h=innerHeight;cv.style.width=w+'px';cv.style.height=h+'px';
  cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);
  S=Math.min(cv.height/VH,cv.width/(cv.height>cv.width?600:MINW));VW=cv.width/S;viewH=cv.height/S;
  if(typeof buildOverlays==='function')buildOverlays();
}
addEventListener('resize',resize);
if(window.visualViewport)visualViewport.addEventListener('resize',resize);

// ---------- utils ----------
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const mtof=m=>440*Math.pow(2,(m-69)/12);
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
// display: Unbounded (wide, so scaled down a touch); UI: Sora; FL = tracked-out caps labels
const FD=s=>`800 ${Math.round(s*0.82)}px "Unbounded","Sora",sans-serif`;
const FU=(s,w=600)=>`${w} ${Math.round(s)}px "Sora",sans-serif`;
const FL=s=>`700 ${Math.round(s)}px "Sora",sans-serif`;
const LS=0.16; // letter spacing for FL labels (em)
const spacing=e=>{if('letterSpacing' in g)g.letterSpacing=e?e+'em':'0px'};
// shrink a font until txt fits maxW; returns the size used
function fitFont(txt,font,size,maxW){g.font=font(size);const w=g.measureText(txt).width;if(w>maxW){size=size*maxW/w;g.font=font(size)}return size}
const TAU=Math.PI*2;
const hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
const hslRgb=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return`${Math.round(f(0)*255)},${Math.round(f(8)*255)},${Math.round(f(4)*255)}`};
function rrect(x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)}

// ---------- constants ----------
const PB=32;                       // beats per phase
let BPM=128,SPB=60/128,SPD=1;      // set per track (see tracks.js)
const phaseOf=b=>b<0?0:Math.floor(b/PB);
const NAMES=['WARM UP','IGNITION','VELOCITY','OVERDRIVE','HYPERSPACE','SINGULARITY','TRANSCEND'];
const RANKS=[['D',0,'#9a9ab8'],['C',8000,'#5ad1ff'],['B',30000,'#6dff9a'],['A',80000,'#ffd84a'],['S',180000,'#ff7a3d'],['SS',350000,'#ff3dd8']];
const PR=7;           // player hit radius
const SR=9;           // shard radius
const NOTE_R=24;      // note pickup radius
const MAGNET=90;      // note magnet radius
// timing windows in seconds from the nearest beat
const PULSE=[{n:'PERFECT',w:0.04,r:230,c:'255,240,120'},{n:'GREAT',w:0.075,r:160,c:'120,255,220'},{n:'GOOD',w:0.11,r:100,c:'180,200,255'},{n:'MISS',w:99,r:40,c:'170,170,200'}];
