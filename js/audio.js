// Pulsar - WebAudio synth engine, music sequencer, sound effects
'use strict';
// ---------- audio ----------
let AC=null,out,comp,music,sfxBus,bassBus,delayIn,noiseBuf,muted=store.get('pulsar.mute',false);
function initAudio(){
  if(AC)return;
  try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null;return}
  comp=AC.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;
  out=AC.createGain();out.gain.value=muted?0:1;comp.connect(out);out.connect(AC.destination);
  music=AC.createGain();music.gain.value=0.55;music.connect(comp);
  sfxBus=AC.createGain();sfxBus.gain.value=0.5;sfxBus.connect(comp);
  bassBus=AC.createGain();bassBus.connect(music);
  delayIn=AC.createGain();delayIn.gain.value=0.3;
  const dl=AC.createDelay(1);dl.delayTime.value=SPB*0.75;const fb=AC.createGain();fb.gain.value=0.35;
  delayIn.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(music);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
function gn(dest){const n=AC.createGain();n.gain.value=0;n.connect(dest);return n}
function env(n,t,a,peak,d){n.gain.setValueAtTime(0.0001,t);n.gain.exponentialRampToValueAtTime(peak,t+a);n.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
function osc(type,f,t,dur,dest){const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.connect(dest);o.start(t);o.stop(t+dur+0.05);return o}
function filt(type,f,q,dest){const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(dest);return b}
function noise(t,dur,type,f,vol,q,dest,loop){
  const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=!!loop;
  const n=gn(dest),fl=filt(type,f,q,n);s.connect(fl);env(n,t,0.002,vol,dur);
  s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);return{fl,n};
}
const I={
  kick(t){const n=gn(music);env(n,t,0.002,0.95,0.38);const o=osc('sine',155,t,0.45,n);o.frequency.exponentialRampToValueAtTime(42,t+0.13);
    bassBus.gain.setValueAtTime(0.15,t);bassBus.gain.linearRampToValueAtTime(1,t+0.2)},
  hat(t,v){noise(t,0.045,'highpass',7500,0.2*v,1,music)},
  snare(t,v){noise(t,0.17,'bandpass',1900,0.55*v,0.7,music);const n=gn(music);env(n,t,0.002,0.25*v,0.09);const o=osc('triangle',230,t,0.12,n);o.frequency.exponentialRampToValueAtTime(130,t+0.1)},
  bass(t,m,dur){const n=gn(bassBus);env(n,t,0.005,0.3,dur);const f=filt('lowpass',2200,6,n);f.frequency.setValueAtTime(2400,t);f.frequency.exponentialRampToValueAtTime(240,t+dur);
    osc('sawtooth',mtof(m),t,dur,f);const o=osc('sawtooth',mtof(m),t,dur,f);o.detune.value=9},
  pluck(t,m,v){const n=gn(music);n.connect(delayIn);env(n,t,0.003,v,0.22);const f=filt('lowpass',4000,2,n);f.frequency.setValueAtTime(4200,t);f.frequency.exponentialRampToValueAtTime(800,t+0.2);osc('square',mtof(m),t,0.25,f)},
  lead(t,m,dur){const n=gn(music);n.connect(delayIn);env(n,t,0.01,0.075,dur);const f=filt('lowpass',3400,1,n);
    const a=osc('sawtooth',mtof(m),t,dur,f);a.detune.value=-11;const b=osc('sawtooth',mtof(m),t,dur,f);b.detune.value=11},
  pad(t,tones,dur){for(const m of tones){const n=gn(music);n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(0.028,t+0.5);n.gain.linearRampToValueAtTime(0,t+dur);osc('triangle',mtof(m-12),t,dur,n)}},
  sweep(t,dur){const s=noise(t,dur,'bandpass',300,0.3,2,music,true);s.n.gain.cancelScheduledValues(t);s.n.gain.setValueAtTime(0.001,t);s.n.gain.linearRampToValueAtTime(0.28,t+dur);s.n.gain.linearRampToValueAtTime(0,t+dur+0.03);s.fl.frequency.setValueAtTime(300,t);s.fl.frequency.exponentialRampToValueAtTime(9000,t+dur)},
  crash(t){noise(t,1.5,'highpass',2500,0.32,0.7,music)},
  boom(t){const n=gn(music);env(n,t,0.003,0.9,0.9);const o=osc('sine',75,t,1,n);o.frequency.exponentialRampToValueAtTime(28,t+0.8)},
  click(t){noise(t,0.03,'highpass',3000,0.45,1,music);const n=gn(music);env(n,t,0.002,0.15,0.05);osc('square',1760,t,0.06,n)}
};
const SFX={
  play(type,f,f2,dur,vol){if(!AC)return;const t=AC.currentTime;const n=gn(sfxBus);env(n,t,0.004,vol,dur);const o=osc(type,f,t,dur,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur)},
  pick(i,gold){const m=PENTA[i%PENTA.length];this.play('triangle',mtof(m),0,0.18,0.35);this.play('square',mtof(m+12),0,0.08,0.06);if(gold){this.play('triangle',mtof(m+7),0,0.3,0.25);this.play('sine',mtof(m+19),0,0.4,0.15)}},
  up(m){if(!AC)return;const t=AC.currentTime;[0,4,7,12].forEach((k,i)=>{const n=gn(sfxBus);env(n,t+i*0.045,0.004,0.22,0.15);osc('square',mtof(72+m+k),t+i*0.045,0.2,n)})},
  tick(){this.play('sine',2400,0,0.03,0.04)},
  gate(close){if(!AC)return;noise(AC.currentTime,0.12,'bandpass',close?7000:4500,0.25,3,sfxBus);this.play('sine',close?2637:1760,0,0.12,0.12)},
  hit(){if(!AC)return;noise(AC.currentTime,0.45,'lowpass',900,0.8,1,sfxBus);this.play('sawtooth',220,45,0.4,0.35)},
  over(){this.play('sawtooth',440,35,1.1,0.3);this.play('square',220,20,1.2,0.12)},
  rank(){if(!AC)return;const t=AC.currentTime;[57,64,69,76].forEach((m,i)=>{const n=gn(sfxBus);env(n,t+i*0.06,0.005,0.2,0.5);osc('sawtooth',mtof(m),t+i*0.06,0.55,n)})},
  ui(){this.play('triangle',1320,1980,0.08,0.18)}
};
const PROG=[{r:45,t:[57,60,64,69]},{r:41,t:[53,57,60,65]},{r:48,t:[55,60,64,67]},{r:43,t:[55,59,62,67]}];
const leadCache={};
function leadPat(p){
  if(leadCache[p])return leadCache[p];
  const r=mulberry(p*977+31),sc=[57,60,62,64,67,69,72,74,76];let i=4;const a=[];
  for(let k=0;k<16;k++){if(r()<0.68){i=clamp(i+Math.round((r()*2-1)*2.2),0,sc.length-1);a.push(sc[i]+12)}else a.push(null)}
  a[0]=a[0]||69+12;return leadCache[p]=a;
}
const mus={step:0,next:0};
function playStep(step,t){
  if(step<0){if(step%4===0)I.click(t);return}
  const beat=step>>2,s=step&3,p=phaseOf(beat),ib=beat%PB,L=Math.min(p,5),ch=PROG[(beat>>2)%4];
  const build=ib>=28,cut=build&&ib>=30;
  if(ib===0&&s===0&&p>0){I.crash(t);I.boom(t)}
  if(s===0&&!cut)I.kick(t);
  if(s===0&&beat%4===0)I.pad(t,ch.t,4*SPB);
  if(build){if(ib>=30||s%2===0)I.snare(t,0.35+((ib-28)*4+s)/16*0.6);if(ib===28&&s===0)I.sweep(t,4*SPB)}
  else if(L>=1&&s===0&&beat%2===1)I.snare(t,0.9);
  if(L>=2)I.hat(t,s===2?1:0.45);else if(s===2)I.hat(t,L?0.9:0.45);
  if(!cut&&(L>=2?s!==0:s===2))I.bass(t,ch.r,SPB/4*0.9);
  if(L>=1&&(L>=2||s%2===0)){const seq=[0,1,2,3,2,1,3,2];I.pluck(t,ch.t[seq[step%8]]+12,L>=3?0.085:0.06)}
  if(L>=3&&s%2===0&&!build){const n=leadPat(p)[(beat%8)*2+(s>>1)];if(n!=null)I.lead(t,n,SPB/2*0.9)}
}
setInterval(()=>{
  if(!AC||state!=='play'||paused)return;
  while(mus.next<AC.currentTime+0.12){playStep(mus.step,mus.next);mus.next+=SPB/4;mus.step++}
},25);


// extra sound effects
SFX.pulse=function(q){if(!AC)return;const t=AC.currentTime;
  if(q===0){[0,7,12].forEach((k,i)=>{const n=gn(sfxBus);env(n,t+i*0.03,0.004,0.22,0.3);osc('sawtooth',mtof(69+k),t+i*0.03,0.35,n)});noise(t,0.3,'bandpass',5000,0.25,2,sfxBus)}
  else if(q===1){this.play('triangle',mtof(76),mtof(88),0.18,0.3);noise(t,0.15,'bandpass',3500,0.18,2,sfxBus)}
  else this.play('triangle',mtof(64),mtof(57),0.12,0.2)};
SFX.conv=function(i){this.play('sine',mtof(PENTA[i%PENTA.length]+12),0,0.09,0.09)};
SFX.od=function(){if(!AC)return;const t=AC.currentTime;[0,4,7,11,12,16,19,24].forEach((k,i)=>{const n=gn(sfxBus);env(n,t+i*0.04,0.004,0.18,0.25);osc('square',mtof(60+k),t+i*0.04,0.3,n)})};

