// Pulsar - guided tutorial: five short steps, no harmony loss, skippable. Runs on Neon Drive.
'use strict';
const TUT=[
  {n:'MOVE',t:'move with the mouse, a finger or the arrow keys',goal:'collect the rings',need:6,mode:'drift',count:R=>R.notes},
  {n:'PULSE',t:'tap, click or press space on the beat, when the closing square meets the ship',goal:'land GOOD or better',need:4,mode:'drift',count:R=>R.tutGood||0},
  {n:'CONVERT',t:'solid = danger. pulse while shards are close to turn them into points',goal:'convert shards',need:12,mode:'drift',count:R=>R.converted},
  {n:'RUNNER',t:'tap to flip gravity, on the beat each spike reaches you',goal:'clear spikes',need:4,mode:'runner',count:R=>R.dodges},
  {n:'ORBIT',t:'tap to reverse before the hatched laser fires',goal:'dodge lasers',need:3,mode:'orbit',count:R=>R.spokeOk||0}
];
function startTutorial(){
  const keep=selTrack;selTrack=0;startRun('free');selTrack=keep;
  const R=run;R.tut={step:0,base:0,next:-1,done:-1};R.best=0;R.ghost=null;
  fx.banner={t:0,a:'TUTORIAL',b:'5 short steps · nothing can hurt you here',small:true};
}
function tutStep(R){return TUT[R.tut.step]}
function tutProgress(R){const S=tutStep(R);return S?clamp(S.count(R)-R.tut.base,0,S.need):0}
function tutGo(R,i){
  const T=R.tut;T.step=i;const S=TUT[i];
  for(const e of R.ents)if(e.k===1){e.k=2;e.mag=1}
  R.obs=[];R.spokes=[];R.ems=[];
  if(!S){T.done=R.beat;fx.banner={t:0,a:'READY',b:'you know the signal · press play',small:true};SFX.od();ripple(R.x,R.y,Math.hypot(VW,viewH),0.8,120);return}
  if(S.mode!==R.gm){enterMode(R,S.mode);fx.portal=1;ripple(R.x,R.y,Math.hypot(VW,viewH),0.7,90)}
  T.base=S.count(R);
}
function tutUpdate(R){
  const T=R.tut;if(!T)return;
  if(T.done>=0){if(R.beat-T.done>3)tutFinish(false);return}
  if(T.next<0&&tutProgress(R)>=tutStep(R).need){T.next=Math.ceil(R.beat+0.5);pop('CLEAR',INK,30,R.x+20,R.y-40);SFX.rank();ring(R.x,R.y,INK,40,0.7,8)}
  if(T.next>=0&&R.beat>=T.next){T.next=-1;tutGo(R,T.step+1)}
}
// per-beat spawns for the current step
function tutBeat(R,k){
  const T=R.tut;if(!T||T.done>=0||k<1)return;const S=tutStep(R);if(!S)return;
  if(S.n==='MOVE'||S.n==='PULSE'){
    if(R.ents.filter(e=>e.k===0).length<4){const [x,y]=farPoint(R,200);ent(R,x,y,0,0,0)}
  }else if(S.n==='CONVERT'){
    if(k%2===0){const a0=Math.random()*TAU;for(let i=0;i<10;i++){const a=a0+i/10*TAU;ent(R,R.x+Math.cos(a)*190,R.y+Math.sin(a)*190,a+Math.PI,45,1)}}
  }else if(S.n==='RUNNER'){
    if(k%2===0){const side=-R.lastSide;R.lastSide=side;R.obs.push({type:'spike',b:k+4,side,done:false})}
  }else if(S.n==='ORBIT'){
    if(k%4===0){const t=k+2;R.spokes.push({t,a:R.ang+R.odir*orbW()*(t-R.beat),born:R.beat,done:false,fire:-9})}
  }
}
function tutFinish(skipped){
  profile.tut=true;saveProfile();if(!skipped)achv('tut');
  toMenu();
}
// instruction card at the bottom of the screen
function drawTut(R){
  const T=R.tut;if(!T||T.done>=0)return;const S=tutStep(R);if(!S)return;
  const w=Math.min(620,VW-32),h=104,x=VW/2-w/2,y=viewH-h-56;
  box(x,y,w,h,0.82,0.2,10);
  label('TUTORIAL · '+pad2(T.step+1)+' / '+pad2(TUT.length),x+20,y+22,10,ink(0.5));
  tag(S.n,x+w-86,y+22,10,'right');
  btn('skip',x+w-76,y+10,60,24,'SKIP',false);
  g.font=FM(14,500);g.textAlign='left';g.textBaseline='middle';g.fillStyle=ink();
  const txt=S.t,maxW=w-40;let line='',ly=y+50;
  for(const wd of txt.split(' ')){const t2=line?line+' '+wd:wd;if(g.measureText(t2).width>maxW){g.fillText(line,x+20,ly);ly+=19;line=wd}else line=t2}
  g.fillText(line,x+20,ly);
  const prog=tutProgress(R);label(S.goal.toUpperCase(),x+20,y+h-16,9,ink(0.5));
  for(let i=0;i<S.need;i++){const bx=x+w-20-(S.need-i)*14;if(i<prog){g.fillStyle=ink();g.fillRect(bx,y+h-22,10,10)}else{g.strokeStyle=ink(0.5);g.lineWidth=1;g.strokeRect(bx+0.5,y+h-21.5,9,9)}}
}
