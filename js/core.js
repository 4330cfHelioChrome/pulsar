// Pulsar - canvas, utilities, constants
'use strict';
// ---------- canvas / view ----------
const cv=document.getElementById('c'),g=cv.getContext('2d');
const VH=720,MINW=960;
let VW=1280,viewH=720,S=1,DPR=1;
function resize(){
  DPR=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(innerWidth*DPR);cv.height=Math.round(innerHeight*DPR);
  S=Math.min(cv.height/VH,cv.width/MINW);VW=cv.width/S;viewH=cv.height/S;
}
addEventListener('resize',resize);resize();

// ---------- utils ----------
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const mtof=m=>440*Math.pow(2,(m-69)/12);
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
const FD=s=>`${s}px "Russo One",Impact,sans-serif`;
const FU=(s,w=600)=>`${w} ${s}px "Chakra Petch",sans-serif`;
const TAU=Math.PI*2;

// ---------- constants ----------
const BPM=128,SPB=60/BPM,PB=32;
const phaseOf=b=>b<0?0:Math.floor(b/PB);
const NAMES=['WARM UP','IGNITION','VELOCITY','OVERDRIVE','HYPERSPACE','SINGULARITY','TRANSCEND'];
const HUES=[188,318,32,268,150,350,205];
const hueOf=p=>(HUES[p%HUES.length]+Math.floor(p/HUES.length)*40)%360;
const RANKS=[['D',0,'#9a9ab8'],['C',8000,'#5ad1ff'],['B',30000,'#6dff9a'],['A',80000,'#ffd84a'],['S',180000,'#ff7a3d'],['SS',350000,'#ff3dd8']];
const PENTA=[69,72,74,76,79,81,84,86,88,91,93,96];
const PR=7;           // player hit radius
const SR=9;           // shard radius
const NOTE_R=24;      // note pickup radius
const MAGNET=90;      // note magnet radius
const PULSE=[{n:'PERFECT',w:0.09,r:230,c:'255,240,120'},{n:'GREAT',w:0.18,r:165,c:'120,255,220'},{n:'GOOD',w:0.5,r:95,c:'180,200,255'}];

