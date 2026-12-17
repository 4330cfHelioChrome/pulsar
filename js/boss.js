// Pulsar - CORE boss: appears every 6th phase (6, 12, ...). You move freely (DRIFT controls), dodge its
// beat-synced patterns and damage it with pulses fired close to it. Destroy it before the build-up for a big bonus.
'use strict';
const BOSS_R=46;
function bossPos(R,b){const k=clamp((b-R.boss.born)/2,0,1),e=1-Math.pow(1-k,3);
  const x=VW/2+Math.sin(b*Math.PI/16)*VW*0.26,y=viewH*0.34+Math.sin(b*Math.PI/8)*viewH*0.1;
  return{x,y:lerp(-120,y,e)}}
function bossEnter(R){
  const mx=DIFFS[R.diff||'normal'].boss;
  R.boss={born:R.beat,hp:mx,max:mx,flash:0,dead:false,deadAt:0,hits0:R.hits,escaped:false,x:VW/2,y:-120,spin:0};
  R.tx=R.x;R.ty=R.y;
}
// one call per beat while the boss phase runs
function bossBeat(R,b,p){
  const B=R.boss;if(!B||B.dead||B.escaped)return;
  const ib=b%PB;if(ib<2)return;
  if(ib>=28){if(!B.escaped){B.escaped=true;if(!R.demo){fx.banner={t:0,a:'CORE ESCAPED',b:'',compact:true}}}return}
  const bar=(ib>>2)%4,sp=150+Math.min(p,10)*6,{x,y}=bossPos(R,b),hard=(R.diff||'normal')==='hard';
  if(bar===0){const n=hard?20:16,off=b*0.37;for(let i=0;i<n;i++)ent(R,x,y,off+i/n*TAU,sp,i%3===0?0:1)}
  else if(bar===1){for(let h=0;h<2;h++)R.ems.push({type:'spiral',x,y,at:b+h*0.5,until:b+h*0.5+0.01,next:b+h*0.5,step:0.5,ang:b*0.9+h,spin:0.4,arms:hard?4:3,sp,sh:0.75,born:b-0.5})}
  else if(bar===2){const a=Math.atan2(R.y-y,R.x-x);for(let i=-2;i<=2;i++)ent(R,x,y,a+i*0.2,sp*1.1,i===0?0:1);if(b%2===0)for(let i=0;i<10;i++)ent(R,x,y,i/10*TAU+0.3,sp*0.7,0)}
  else{const a0=(b%2)*Math.PI/4;for(let k=0;k<4;k++)for(let j=0;j<3;j++)ent(R,x,y,a0+k*Math.PI/2,sp*(0.8+j*0.2),j===1&&k%2?0:1)}
  B.flash=Math.max(B.flash,0.35);
}
function bossUpdate(R,b,db,inv){
  const B=R.boss;if(!B)return;
  B.spin+=db*(B.dead?6:1.2);B.flash=Math.max(0,B.flash-db*3);
  if(B.dead){B.y-=0;return}
  const P=B.escaped?{x:B.x,y:B.y-db*400}:bossPos(R,b);B.x=P.x;B.y=P.y;
  if(!B.escaped&&!inv&&!R.demo&&Math.hypot(R.x-B.x,R.y-B.y)<BOSS_R+PR){hit(R);R.x+=(R.x-B.x)*0.3;R.y+=(R.y-B.y)*0.3}
}
// called from doPulse for every non-MISS pulse
function bossPulse(R,q,auto,P){
  const B=R.boss;if(R.gm!=='boss'||!B||B.dead||B.escaped||R.beat-B.born<2)return;
  if(Math.hypot(R.x-B.x,R.y-B.y)>P.r+BOSS_R)return;
  const dmg=auto?2:[3,2,1][q];B.hp-=dmg;B.flash=1;
  if(!R.demo){pop('-'+dmg,INK,22,B.x+BOSS_R,B.y-BOSS_R);addScore(R,dmg*60*R.mult);ripple(B.x,B.y,110,0.28,14);fx.shake=Math.max(fx.shake,6)}
  ring(B.x,B.y,INK,8,0.35,4);
  if(B.hp<=0)bossDown(R);
}
function bossDown(R){
  const B=R.boss;B.dead=true;B.deadAt=R.beat;B.hp=0;
  for(const e of R.ents)if(e.k===1){e.k=2;e.mag=1}
  R.ems=[];
  burst(B.x,B.y,160,INK,12,true);ring(B.x,B.y,INK,50,1,14);ring(B.x,B.y,INK,30,0.8,6);
  if(R.demo)return;
  const D2=Math.hypot(VW,viewH);ripple(B.x,B.y,D2,0.9,140);ripple(B.x,B.y,D2,1,20,0.15);ripple(B.x,B.y,D2*0.5,0.6,10,0.3);
  const bon=4000*(R.phase+1)*R.mult;addScore(R,bon);
  fx.banner={t:0,a:'CORE DOWN',b:'+'+fmt(bon),small:true};fx.flash=0.9;fx.flashC=INK;fx.shake=30;fx.zoom=0.1;fx.glitch=0.5;
  SFX.od();profile.bossKills=(profile.bossKills||0)+1;saveProfile();achv('boss');if(R.hits===B.hits0)achv('bossP');
}
// ---------- drawing ----------
function drawBoss(R){
  const B=R.boss;if(!B)return;
  if(B.dead&&R.beat-B.deadAt>1.5)return;
  const k=B.dead?clamp((R.beat-B.deadAt)/1.5,0,1):0,a=1-k,p=R.pulse,x=B.x,y=B.y,dmg=1-B.hp/B.max;
  g.save();g.globalAlpha=a;g.translate(x,y);
  // outer hexagon breathes on the beat
  const r1=BOSS_R+12+p*8+k*60;g.strokeStyle=ink();g.lineWidth=2;g.save();g.rotate(B.spin*0.5);poly(0,0,r1,6,0);g.restore();
  // hatched body
  g.save();g.rotate(-B.spin*0.3);g.beginPath();for(let i=0;i<6;i++){const an=i/6*TAU;i?g.lineTo(Math.cos(an)*BOSS_R,Math.sin(an)*BOSS_R):g.moveTo(Math.cos(an)*BOSS_R,Math.sin(an)*BOSS_R)}g.closePath();
  g.fillStyle=paper(0.9);g.fill();g.fillStyle=hatch(0.6,6);g.fill();g.strokeStyle=ink();g.lineWidth=2.5;g.stroke();g.restore();
  // cracks grow as it loses HP
  g.strokeStyle=paper();g.lineWidth=3;const nc=Math.floor(dmg*7);
  for(let i=0;i<nc;i++){const an=i*2.39+0.4,l=BOSS_R*(0.6+0.4*((i*0.37)%1));g.beginPath();g.moveTo(Math.cos(an)*10,Math.sin(an)*10);g.lineTo(Math.cos(an+0.2)*l*0.6,Math.sin(an+0.2)*l*0.6);g.lineTo(Math.cos(an)*l,Math.sin(an)*l);g.stroke()}
  // solid core
  const cs=14+p*5+B.flash*6;g.save();g.rotate(B.spin);g.fillStyle=ink();g.fillRect(-cs,-cs,cs*2,cs*2);g.fillStyle=paper();g.fillRect(-cs*0.35,-cs*0.35,cs*0.7,cs*0.7);g.restore();
  // HP ring
  if(!B.dead){g.strokeStyle=ink(0.2);g.lineWidth=4;g.beginPath();g.arc(0,0,BOSS_R+26,0,TAU);g.stroke();
    g.strokeStyle=ink();g.beginPath();g.arc(0,0,BOSS_R+26,-Math.PI/2,-Math.PI/2+TAU*(B.hp/B.max));g.stroke()}
  if(B.flash>0.5){g.globalAlpha=a*(B.flash-0.5)*1.6;g.fillStyle=ink();g.beginPath();g.arc(0,0,BOSS_R+4,0,TAU);g.fill()}
  g.restore();g.globalAlpha=1;
  // pulse range hint: a dashed circle you need to be inside to hurt it
  if(!B.dead&&!B.escaped&&!R.demo){const rr=PULSE[1].r+BOSS_R,inR=Math.hypot(R.x-x,R.y-y)<rr;g.setLineDash([4,8]);g.strokeStyle=ink(inR?0.45:0.15);g.lineWidth=1;g.beginPath();g.arc(x,y,rr,0,TAU);g.stroke();g.setLineDash([])}
}
function drawBossHUD(R){
  const B=R.boss;if(R.gm!=='boss'||!B||B.dead||B.escaped)return;
  const w=Math.min(360,VW*0.5),x=VW/2-w/2,y=VW>=820?84:150,n=B.max,sw=w/n;
  label('CORE',x,y,10,ink(0.7));g.font=FM(11,700);g.textAlign='right';g.fillStyle=ink();g.fillText(Math.max(0,Math.ceil(B.hp))+' / '+B.max,x+w,y);
  for(let i=0;i<n;i++){g.fillStyle=ink(i<B.hp?0.95:0.12);g.fillRect(x+i*sw,y+10,Math.max(1,sw-1.5),6)}
}
