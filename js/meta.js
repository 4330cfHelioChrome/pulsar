// Pulsar - meta layer: settings, difficulty, profile/XP, unlocks, achievements, ghost runs, share text
'use strict';
// ---------- settings ----------
const CFG_DEF={music:0.8,sfx:0.8,fx:2,shake:true,flash:true,ghost:true,offset:0,diff:'normal',skin:'diamond',trail:'line'};
const cfg=Object.assign({},CFG_DEF,store.get('pulsar.cfg',{}));
const saveCfg=()=>store.set('pulsar.cfg',cfg);

// ---------- difficulty ----------
// win: judgement window scale, dmg: harmony lost per hit, spd: shard speed, dens: formation density,
// score: score multiplier, tier: RUNNER rhythm set offset, boss: core HP
const DIFFS={
  easy:  {id:'easy',  n:'EASY',  win:1.35,dmg:14,spd:0.86,dens:0.72,score:0.75,tier:-1,boss:28},
  normal:{id:'normal',n:'NORMAL',win:1,   dmg:22,spd:1,   dens:1,   score:1,   tier:0, boss:40},
  hard:  {id:'hard',  n:'HARD',  win:0.8, dmg:30,spd:1.12,dens:1.25,score:1.35,tier:1, boss:54}
};
const DIFF_ORDER=['easy','normal','hard'];
const D=()=>DIFFS[(run&&!run.demo&&run.diff)||cfg.diff]||DIFFS.normal;

// ---------- profile, XP and levels ----------
const profile=Object.assign({xp:0,runs:0,ach:{},tut:false,days:[],played:[],bossKills:0},store.get('pulsar.profile',{}));
const saveProfile=()=>store.set('pulsar.profile',profile);
const xpNeed=L=>400+250*L;                       // xp to go from level L to L+1
function levelOf(xp){let L=1;while(xp>=xpNeed(L)){xp-=xpNeed(L);L++}return{L,into:xp,need:xpNeed(L)}}
const level=()=>levelOf(profile.xp).L;
// ship skins and trails (all monochrome shapes)
const SKINS=[{id:'diamond',n:'DIAMOND',lv:1},{id:'needle',n:'NEEDLE',lv:3},{id:'ring',n:'HALO',lv:5},{id:'cross',n:'CROSS',lv:7},{id:'square',n:'BLOCK',lv:9},{id:'star',n:'STAR',lv:12}];
const TRAILS=[{id:'line',n:'LINE',lv:1},{id:'dots',n:'DOTS',lv:4},{id:'ribbon',n:'RIBBON',lv:8},{id:'ladder',n:'LADDER',lv:11}];
const TRACK_LV={neon:1,bit:1,deep:2,prism:4,hyper:6,solar:10};
const trackLv=T=>TRACK_LV[T.id]||1;
const trackOpen=T=>level()>=trackLv(T);
function unlocksAt(L){
  const u=[];
  for(const T of TRACKS)if(trackLv(T)===L&&L>1)u.push('TRACK · '+T.name.toUpperCase());
  for(const s of SKINS)if(s.lv===L&&L>1)u.push('SHIP · '+s.n);
  for(const s of TRAILS)if(s.lv===L&&L>1)u.push('TRAIL · '+s.n);
  return u;
}

// ---------- achievements ----------
const ACH=[
  {id:'first',n:'FIRST SIGNAL',d:'finish a run'},
  {id:'tut',n:'BRIEFED',d:'complete the tutorial'},
  {id:'rankB',n:'IN TUNE',d:'reach rank B'},
  {id:'rankA',n:'ON THE GRID',d:'reach rank A'},
  {id:'rankS',n:'SIGNAL CLEAR',d:'reach rank S'},
  {id:'rankSS',n:'PURE SIGNAL',d:'reach rank SS'},
  {id:'perf50',n:'METRONOME',d:'50 PERFECT pulses in one run'},
  {id:'chain15',n:'CHAIN REACTION',d:'a chain of 15'},
  {id:'chain30',n:'CASCADE',d:'a chain of 30'},
  {id:'mult8',n:'FULL SCALE',d:'reach the ×8 multiplier'},
  {id:'od5',n:'OVERLOAD',d:'5 overdrives in one run'},
  {id:'runner',n:'CLEAN RUN',d:'clear a RUNNER phase without a hit'},
  {id:'orbit',n:'STABLE ORBIT',d:'clear an ORBIT phase without a hit'},
  {id:'boss',n:'CORE DOWN',d:'destroy the CORE'},
  {id:'bossP',n:'UNTOUCHED',d:'destroy the CORE without a hit'},
  {id:'phase9',n:'DEEP SIGNAL',d:'reach phase 9'},
  {id:'hardS',n:'HARD LINE',d:'rank S on HARD'},
  {id:'daily3',n:'ROUTINE',d:'play the daily run on 3 days'},
  {id:'tracks',n:'FULL SET',d:'play every track'},
  {id:'notes500',n:'COLLECTOR',d:'collect 500 notes in one run'},
  {id:'calib',n:'IN SYNC',d:'calibrate your audio offset'},
  {id:'lv10',n:'VETERAN',d:'reach level 10'}
];
let toasts=[];
function achv(id){
  if(profile.ach[id])return;const a=ACH.find(a=>a.id===id);if(!a)return;
  profile.ach[id]=Date.now();saveProfile();toasts.push({a,t:0});
  if(run&&!run.demo){run.newAch=run.newAch||[];run.newAch.push(a.n)}
  if(typeof SFX!=='undefined')SFX.rank();
}
function updateToasts(dt){for(const t of toasts)t.t+=dt;toasts=toasts.filter(t=>t.t<3.2)}

// ---------- ghost: your best run on this track + difficulty, sampled 8x per beat ----------
const ghostKey=(mode,tid,diff)=>'pulsar.ghost.'+(mode==='daily'?'daily.'+today():tid)+'.'+diff;
function ghostRecord(R){
  if(R.demo||R.tut||R.beat<0)return;const i=Math.floor(R.beat*8);R.rec=R.rec||[];
  if(i>=R.rec.length&&R.rec.length<8000){while(R.rec.length<=i)R.rec.push([Math.round(R.x),Math.round(R.y),Math.round(R.score)])}
}
function ghostLoad(R){R.ghost=cfg.ghost?store.get(ghostKey(R.mode,R.trackId,R.diff),null):null}
function ghostAt(R){const G=R.ghost;if(!G||R.beat<0)return null;const i=Math.floor(R.beat*8);return i<G.length?G[i]:null}
function ghostSave(R){if(R.rec&&R.rec.length>16)store.set(ghostKey(R.mode,R.trackId,R.diff),R.rec)}

// ---------- end of run: stats, XP, achievements ----------
function finishRun(R){
  if(R.demo||R.tut)return;
  const before=level();
  profile.runs++;
  if(!profile.played.includes(R.trackId))profile.played.push(R.trackId);
  if(R.mode==='daily'&&!profile.days.includes(today()))profile.days.push(today());
  const xp=Math.floor(R.score/160)+R.phase*30+40;R.xpGain=xp;profile.xp+=xp;
  R.lvBefore=before;R.lvAfter=level();R.unlocked=[];for(let L=before+1;L<=R.lvAfter;L++)R.unlocked.push(...unlocksAt(L));
  saveProfile();
  achv('first');
  if(R.score>=30000)achv('rankB');if(R.score>=80000)achv('rankA');if(R.score>=180000)achv('rankS');if(R.score>=350000)achv('rankSS');
  if(R.diff==='hard'&&R.score>=180000)achv('hardS');
  if(R.perfects>=50)achv('perf50');if(R.notes>=500)achv('notes500');if(R.phase>=8)achv('phase9');
  if(profile.days.length>=3)achv('daily3');if(TRACKS.every(T=>profile.played.includes(T.id)))achv('tracks');
  if(R.lvAfter>=10)achv('lv10');
  if(R.newBest)ghostSave(R);
}

// ---------- share text: phase squares ■ clean · ▣ hit but cleared · □ where it ended ----------
function shareText(R){
  const sq=(R.phaseLog||[]).map(c=>c?'▣':'■').join('')+'□';
  const head=R.mode==='daily'?'PULSAR DAILY '+today():'PULSAR · '+track.name.toUpperCase();
  return `${head}\n${R.rank[0]} · ${fmt(R.score)} · ${DIFFS[R.diff].n}\n${sq}\nphase ${R.phase+1} · ×${R.maxMult} · chain ${R.bestChain}\n${location.href.split('#')[0]}`;
}
async function shareRun(R){
  const txt=shareText(R);
  try{if(navigator.share){await navigator.share({text:txt});return 'SHARED'}}catch(e){if(e&&e.name==='AbortError')return ''}
  try{await navigator.clipboard.writeText(txt);return 'COPIED'}catch(e){return 'COPY FAILED'}
}
