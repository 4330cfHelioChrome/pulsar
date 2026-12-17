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
const TAU=Math.PI*2;
function rrect(x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)}

// ---------- constants ----------
const PB=32;                       // beats per phase
let BPM=128,SPB=60/128,SPD=1;      // set per track (see tracks.js)
const phaseOf=b=>b<0?0:Math.floor(b/PB);
const NAMES=['WARM UP','IGNITION','VELOCITY','OVERDRIVE','HYPERSPACE','SINGULARITY','TRANSCEND'];
const RANKS=[['D',0,'#6b6a66'],['C',8000,'#8f8e89'],['B',30000,'#b0aea8'],['A',80000,'#cfcdc7'],['S',180000,'#eceae4'],['SS',350000,'#ffffff']];
const PR=7;           // player hit radius
const SR=9;           // shard radius
const NOTE_R=24;      // note pickup radius
const MAGNET=90;      // note magnet radius
// timing windows in seconds from the nearest beat
const PULSE=[{n:'PERFECT',w:0.04,r:230,c:'255,255,252'},{n:'GREAT',w:0.075,r:160,c:'214,212,206'},{n:'GOOD',w:0.11,r:100,c:'160,158,153'},{n:'MISS',w:99,r:40,c:'100,99,96'}];
