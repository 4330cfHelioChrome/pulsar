// Pulsar - WebAudio synth engine, pattern sequencer, sound effects, spectrum analyser
'use strict';
let AC=null,out,comp,music,secG,musicLP,musicVol,tapeOn=false,sfxBus,bassBus,duck,delayIn,delayNode,delay2,revIn,hatPan,ohatPan,hardIn,B,sawF,sawL,sawR,noiseBuf,analyser,muted=store.get('pulsar.mute',false);
const freq=new Uint8Array(128);
const fft={bass:0,mid:0,high:0,live:false};
function initAudio(){
  if(AC)return;
  try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null;return}
  // master bus: gentle glue compressor (slow attack lets transients through) -> makeup -> fast peak limiter
  comp=AC.createDynamicsCompressor();comp.threshold.value=-20;comp.knee.value=10;comp.ratio.value=2;comp.attack.value=0.02;comp.release.value=0.22;
  const mk=AC.createGain(),lim=AC.createDynamicsCompressor();mk.gain.value=1.1;
  lim.threshold.value=-4;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=0.001;lim.release.value=0.08;
  out=AC.createGain();out.gain.value=muted?0:1;comp.connect(mk);mk.connect(lim);lim.connect(out);out.connect(AC.destination);
  analyser=AC.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=0.72;lim.connect(analyser);
  music=AC.createGain();music.gain.value=0.55;
  // secG: section level, so drops hit harder than verses and breakdowns even after the master glue
  secG=AC.createGain();music.connect(secG);
  musicLP=AC.createBiquadFilter();musicLP.type='lowpass';musicLP.frequency.value=20000;musicLP.Q.value=0.9;secG.connect(musicLP);musicVol=AC.createGain();musicLP.connect(musicVol);musicVol.connect(comp);
  sfxBus=AC.createGain();sfxBus.connect(comp);applyVolumes();
  // bass bus runs through a soft tanh saturator for warmth and presence on small speakers
  bassBus=AC.createGain();const drive=AC.createWaveShaper(),cv=new Float32Array(1024);
  for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*2.2)/2.2*1.25}drive.curve=cv;drive.oversample='2x';bassBus.connect(drive);drive.connect(music);
  // hard kick: driven into a tanh clipper, then tamed on top
  hardIn=AC.createGain();hardIn.gain.value=4;const hc=AC.createWaveShaper(),hv=new Float32Array(1024);
  for(let i=0;i<1024;i++)hv[i]=Math.tanh((i/511.5-1)*3)*0.33;hc.curve=hv;hc.oversample='2x';hardIn.connect(hc);hc.connect(filt('lowpass',4200,0.7,music));
  duck=AC.createGain();duck.connect(music); // sidechain bus (chords, pads, reverb and delay returns): pumps on every kick
  // ping-pong delay: first echo left, second right, feeding back; band-limited so repeats stay out of the bass and the hats
  delayIn=AC.createGain();delayIn.gain.value=0.3;
  delayNode=AC.createDelay(1.5);delayNode.delayTime.value=SPB*0.75;delay2=AC.createDelay(1.5);delay2.delayTime.value=SPB*0.75;const fb=AC.createGain();fb.gain.value=0.35;
  const dlf=filt('lowpass',3500,0.7,delay2),dhp=filt('highpass',320,0.7,dlf),pl=pan(duck,-0.65),pr=pan(duck,0.65);
  delayIn.connect(delayNode);delayNode.connect(dhp);dlf.connect(pl);delay2.connect(pr);delay2.connect(fb);fb.connect(delayNode);
  // reverb: generated stereo impulse with 18 ms pre-delay, a few sparse early reflections and a tail that darkens over time,
  // high-passed so the low end stays clean; its return is sidechained so the wash breathes with the kick
  const sr=AC.sampleRate,pre=Math.floor(sr*0.018);
  revIn=AC.createGain();const conv=AC.createConvolver(),len=Math.floor(sr*2.4),ir=AC.createBuffer(2,len,sr);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;
    for(let i=pre;i<len;i++){const k=(i-pre)/(len-pre);lp+=((Math.random()*2-1)-lp)*(0.85-0.72*k);d[i]=lp*Math.pow(1-k,2.8)*Math.min(1,(i-pre)/(sr*0.03))}
    for(let r=0;r<7;r++){const i=pre+Math.floor(sr*(0.004+Math.random()*0.07));d[i]+=(Math.random()<0.5?-1:1)*(0.5-r*0.05)}}
  conv.buffer=ir;const rhp=filt('highpass',280,0.7,conv),rg=AC.createGain();rg.gain.value=0.5;
  revIn.connect(rhp);conv.connect(rg);rg.connect(duck);
  hatPan=pan(music,0.3);ohatPan=pan(music,-0.3);
  // shared instrument buses (pan + delay/reverb sends made once, not per note: keeps the audio thread light)
  const bus=(p,dl,r,dest=music)=>{const g=AC.createGain();g.connect(p?pan(dest,p):dest);if(dl)g.connect(delayIn);if(r)rv(g,r);return g};
  B={pl:bus(-0.4,1,0.2),pr:bus(0.4,1,0.2),pc:bus(0,1,0.2),lead:bus(0,1,0.28),chop:[bus(-0.3,1,0.4),bus(0.3,1,0.4),bus(0,1,0.4)],bell:bus(0,1,0.6),pad:bus(0,0,0.5,duck)};
  // lead: two detuned voices panned slightly apart, each through a shared filter (the lead is monophonic,
  // so the filter envelope is automated on the bus instead of building a filter per note)
  B.leadF=[filt('lowpass',3800,1.1,pan(B.lead,-0.3)),filt('lowpass',3800,1.1,pan(B.lead,0.3))];
  // supersaw: lowpass for the pluck envelope, high-passed so the chords leave the low end to kick and bass
  sawF=filt('lowpass',5200,0.7,duck);rv(sawF,0.22);const sawHP=filt('highpass',170,0.6,sawF);sawL=pan(sawHP,-0.8);sawR=pan(sawHP,0.8);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
// music / sfx volume from settings (squared for a natural fader feel)
function applyVolumes(){if(!AC)return;musicVol.gain.value=cfg.music*cfg.music*1.25;sfxBus.gain.value=0.5*cfg.sfx*cfg.sfx*1.25}
// read the live spectrum once per frame (falls back to a beat-shaped fake when silent)
function readSpectrum(pulse,dt){
  const k=Math.min(1,dt*14);
  if(AC&&analyser&&!muted&&AC.state==='running'){
    analyser.getByteFrequencyData(freq);fft.live=true;
    let b=0,m=0,h=0;for(let i=1;i<5;i++)b+=freq[i];for(let i=6;i<30;i++)m+=freq[i];for(let i=30;i<90;i++)h+=freq[i];
    fft.bass=lerp(fft.bass,b/4/255,k);fft.mid=lerp(fft.mid,m/24/255,k);fft.high=lerp(fft.high,h/60/255,k);
  }else{
    fft.live=false;const t=performance.now()/1000;
    for(let i=0;i<128;i++)freq[i]=Math.max(0,(150-i)*0.9*(0.45+0.55*pulse)*(0.6+0.4*Math.abs(Math.sin(i*0.7+t*3))));
    fft.bass=lerp(fft.bass,0.25+0.6*pulse,k);fft.mid=lerp(fft.mid,0.3+0.3*pulse,k);fft.high=lerp(fft.high,0.25,k);
  }
}
function pan(dest,p){const n=AC.createStereoPanner();n.pan.value=p;n.connect(dest);return n}
function rv(node,a){const s=AC.createGain();s.gain.value=a;node.connect(s);s.connect(revIn);return node} // reverb send
function gn(dest){const n=AC.createGain();n.gain.value=0;n.connect(dest);return n}
function env(n,t,a,peak,d){n.gain.setValueAtTime(0.0001,t);n.gain.exponentialRampToValueAtTime(peak,t+a);n.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
function osc(type,f,t,dur,dest){const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);
  if(tapeOn){o.detune.setValueAtTime(tapeDet(t),t);o.detune.linearRampToValueAtTime(tapeDet(t+dur),t+dur)}
  o.connect(dest);o.start(t);o.stop(t+dur+0.05);return o}
function filt(type,f,q,dest){const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(dest);return b}
function noise(t,dur,type,f,vol,q,dest,loop){
  const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=!!loop;
  if(tapeOn){s.playbackRate.setValueAtTime(2**(tapeDet(t)/1200),t);s.playbackRate.linearRampToValueAtTime(2**(tapeDet(t+dur)/1200),t+dur)}
  const n=gn(dest),fl=filt(type,f,q,n);s.connect(fl);env(n,t,0.002,vol,dur);
  s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);return{fl,n};
}
// ---------- instruments (flavoured by the current track) ----------
const I={
  // dk: sidechain depth (gain the duck bus dips to). Fast dip, then an exponential release over about half a beat,
  // so chords, pads and the reverb/delay returns pump in time instead of snapping back linearly
  kick(t,v,dk=0.25){const T=track,n=gn(T.hard?hardIn:music),tail=T.kickTail;env(n,t,0.002,0.95*v,tail);
    const o=osc(T.chip?'square':'sine',T.chip?220:155,t,tail+0.05,T.chip?filt('lowpass',900,1,n):n);o.frequency.exponentialRampToValueAtTime(T.chip?55:42,t+(T.chip?0.07:0.13));
    bassBus.gain.setTargetAtTime(0.12,t,0.002);bassBus.gain.setTargetAtTime(1,t+0.03,SPB*0.1);
    duck.gain.setTargetAtTime(dk,t,0.003);duck.gain.setTargetAtTime(1,t+0.03,SPB*0.15)},
  hat(t,v){noise(t,track.chip?0.03:0.045,'highpass',track.chip?9000:7500,0.2*v,1,hatPan)},
  ohat(t,v){noise(t,0.22,'highpass',6500,0.14*v,1,ohatPan)},
  snare(t,v){const T=track;
    if(T.clap){for(let i=0;i<3;i++){const c=noise(t+i*0.011,i===2?0.16:0.02,'bandpass',1300,0.5*v,1.2,music);if(i===2)rv(c.n,0.35)}return}
    if(T.chip){noise(t,0.09,'highpass',2500,0.45*v,1,music);return}
    const big=T.bigSnare,ns=noise(t,big?0.32:0.17,'bandpass',big?1500:1900,0.55*v,0.7,music);rv(ns.n,big?0.5:0.3);if(big)ns.n.connect(delayIn);
    const n=gn(music);env(n,t,0.002,0.25*v,0.09);const o=osc('triangle',230,t,0.12,n);o.frequency.exponentialRampToValueAtTime(130,t+0.1)},
  bass(t,m,dur,v,wob){const T=track,n=gn(bassBus);env(n,t,0.005,0.3*v,dur);
    if(wob){const f=filt('lowpass',600,7,n),l=AC.createOscillator(),lg=AC.createGain();l.type='triangle';l.frequency.value=wob;lg.gain.value=520;l.connect(lg);lg.connect(f.frequency);l.start(t);l.stop(t+dur+0.05);
      for(const d of [-14,0,14]){const o=osc('sawtooth',mtof(m),t,dur,f);o.detune.value=d}osc('sine',mtof(m-12),t,dur,n);return}
    if(T.acid){const f=filt('lowpass',500,15,n);f.frequency.setValueAtTime(v>0.8?2600:1300,t);f.frequency.exponentialRampToValueAtTime(260,t+Math.max(0.09,dur));osc('sawtooth',mtof(m),t,dur,f);osc('sine',mtof(m),t,dur,n);return}
    if(T.reese){const f=filt('lowpass',520,3,n);for(const d of [-16,0,16]){const o=osc('sawtooth',mtof(m),t,dur,f);o.detune.value=d}return}
    const f=filt('lowpass',2200,6,n);f.frequency.setValueAtTime(T.chip?3000:2400,t);f.frequency.exponentialRampToValueAtTime(T.chip?1200:240,t+dur);
    osc(T.bassWave,mtof(m),t,dur,f);const o=osc(T.bassWave,mtof(m),t,dur,f);o.detune.value=9},
  pluck(t,m,v,cut=4200,p=0){const n=gn(p<0?B.pl:p>0?B.pr:B.pc);env(n,t,0.003,v,track.chip?0.12:0.22);const f=filt('lowpass',4000,2,n);f.frequency.setValueAtTime(cut,t);f.frequency.exponentialRampToValueAtTime(800,t+0.2);osc(track.arpWave,mtof(m),t,0.25,f)},
  stab(t,tones,v){const n=gn(music);n.connect(delayIn);env(n,t,0.004,0.09*v,0.16);const f=filt('lowpass',2400,3,n);f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(500,t+0.18);for(const m of tones)osc('sawtooth',mtof(m),t,0.2,f)},
  // lead: two detuned voices (left/right) + a centred sub; oct adds a quiet triangle an octave up (drop 2, boss).
  // Longer notes scoop up into pitch and grow a delayed vibrato; synthwave tracks (vib) vibrate from the start
  lead(t,m,dur,v=1,oct=0){const T=track,w=T.leadWave,a=(w==='square'?0.05:w==='triangle'?0.075:0.07)*v,L=dur+0.14,f=mtof(m),long=dur>SPB*0.6;
    const g=[gn(B.leadF[0]),gn(B.leadF[1])];
    for(const n of g){n.gain.setValueAtTime(0.0001,t);n.gain.exponentialRampToValueAtTime(a,t+0.01);n.gain.setValueAtTime(a,t+Math.max(0.02,dur-0.06));n.gain.exponentialRampToValueAtTime(0.0001,t+L)}
    for(const F of B.leadF){F.frequency.setValueAtTime(7000,t);F.frequency.exponentialRampToValueAtTime(2800,t+0.3)}
    const sub=osc('triangle',f/2,t,L,g[0]);sub.connect(g[1]);
    const vs=[osc(w,f,t,L,g[0]),osc(w,f,t,L,g[1])];
    vs.forEach((o,i)=>{const d=i?13:-13;if(tapeOn)return;
      if(long){o.detune.setValueAtTime(d-60,t);o.detune.linearRampToValueAtTime(d,t+0.05)}else o.detune.value=d});
    if(oct){const og=AC.createGain();og.gain.value=0.4*oct;og.connect(g[0]);og.connect(g[1]);osc('triangle',f*2,t,L,og)}
    if((T.vib||dur>=SPB*1.5)&&!tapeOn){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=5.5;
      if(T.vib)lg.gain.value=14;else{lg.gain.setValueAtTime(0,t);lg.gain.setValueAtTime(0,t+0.25);lg.gain.linearRampToValueAtTime(11,t+0.6)}
      l.connect(lg);for(const o of vs)lg.connect(o.detune);l.start(t);l.stop(t+L)}},
  pad(t,tones,dur,k=1){const w=track.padWave,vol=(w==='sawtooth'?0.012:w==='sine'?0.04:0.028)*k;
    const dest=w==='sawtooth'?filt('lowpass',1400,0.7,B.pad):B.pad;
    for(const m of tones){const n=gn(dest);n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(vol,t+0.5);n.gain.linearRampToValueAtTime(0,t+dur);osc(w,mtof(m-12),t,dur,n)}},
  // supersaw chord for one bar: 2 detuned saws per tone on each side (1 square per side for chip), into the sidechain bus.
  // Oscillators run the whole bar and the pattern gates the volume (cheap for busy gates)
  saw(t,tones,pat,v=1,cut=5200,steps=16){const w=track.chordWave||'sawtooth',sq=w==='square',a=(sq?0.028:0.029)*v,q=SPB/4,gates=[];
    for(let i=0;i<steps;i++)if(pat[i]==='x'){let l=1;while(i+l<16&&pat[i+l]!=='x')l++;gates.push([t+(i+(i&1?track.swing||0:0))*q,Math.min(l,steps-i)*q*0.92])}
    if(!gates.length)return;const end=gates[gates.length-1][0]+gates[gates.length-1][1];
    for(const[g0]of gates){sawF.frequency.setValueAtTime(cut*1.6,g0);sawF.frequency.exponentialRampToValueAtTime(cut,g0+0.12)}
    for(const side of [sawL,sawR]){const n=AC.createGain();n.gain.value=0.0001;n.connect(side);
      for(const[g0,d]of gates){n.gain.setValueAtTime(0.0001,g0);n.gain.exponentialRampToValueAtTime(a,g0+0.006);n.gain.setValueAtTime(a,g0+d*0.7);n.gain.exponentialRampToValueAtTime(0.0001,g0+d)}
      const sg=side===sawL?-1:1,dts=sq?[6]:[7,22];for(const m of tones)for(const d of dts){const o=osc(w,mtof(m),t,end-t,n);if(!tapeOn)o.detune.value=sg*d}}},
  // vocal chop: a saw through two vowel formants, with a little pitch scoop
  chop(t,m,dur,v=1,vow=0){const n=AC.createGain();n.connect(B.chop[vow%3]);const d=Math.min(dur,SPB*0.45),V=[[730,1090],[530,1840],[570,840]][vow%3];
    n.gain.setValueAtTime(0.0001,t);n.gain.exponentialRampToValueAtTime(0.5*v,t+0.008);n.gain.setValueAtTime(0.5*v,t+d*0.6);n.gain.exponentialRampToValueAtTime(0.0001,t+d);
    const f1=filt('bandpass',V[0],6,n),f2=filt('bandpass',V[1],9,n),o=osc('sawtooth',mtof(m),t,d,f1);o.connect(f2);
    o.frequency.setValueAtTime(mtof(m-1),t);o.frequency.exponentialRampToValueAtTime(mtof(m),t+0.035)},
  // FM bell / e-piano for verses and breakdowns
  bell(t,m,dur,v=1){const n=gn(B.bell);const d=Math.min(1.8,dur+0.5);env(n,t,0.003,0.11*v,d);
    const c=osc('sine',mtof(m),t,d,n),mo=AC.createOscillator(),mg=AC.createGain();mo.frequency.value=mtof(m)*2;
    mg.gain.setValueAtTime(mtof(m)*1.6,t);mg.gain.exponentialRampToValueAtTime(mtof(m)*0.04,t+d);mo.connect(mg);mg.connect(c.frequency);mo.start(t);mo.stop(t+d+0.05)},
  down(t,dur){const s=noise(t,dur,'bandpass',8000,0.22,1.5,music,true);s.fl.frequency.setValueAtTime(8000,t);s.fl.frequency.exponentialRampToValueAtTime(200,t+dur)},
 // transition cues (see js/trans.js)
  rewind(t,d){const n=gn(music);env(n,t,0.01,0.14,d);const f=filt('bandpass',1600,1.2,n),o=osc('sawtooth',300,t,d,f);
    for(let i=0;i<6;i++){const a=t+i*d/6;o.frequency.setValueAtTime(260+i*40,a);o.frequency.exponentialRampToValueAtTime(2600-i*150,a+d/6*0.9)}
    noise(t,d,'highpass',5000,0.12,0.8,music)},
  whoosh(t,d){const s=noise(t,d,'bandpass',500,0.3,1.4,music,true);s.n.gain.cancelScheduledValues(t);s.n.gain.setValueAtTime(0.001,t);s.n.gain.linearRampToValueAtTime(0.3,t+d*0.8);s.n.gain.linearRampToValueAtTime(0,t+d);
    s.fl.frequency.setValueAtTime(400,t);s.fl.frequency.exponentialRampToValueAtTime(7000,t+d);rv(s.n,0.4)},
  glass(t){rv(noise(t,0.5,'highpass',4000,0.35,0.7,music).n,0.5);for(let i=0;i<5;i++){const n=gn(music);rv(n,0.6);env(n,t+i*0.012,0.002,0.07,0.5);osc('sine',2200+i*913%2900,t+i*0.012,0.55,n)}},
  blips(t,d){const sc=track.scale;for(let i=0;i<8;i++){const n=gn(music);env(n,t+i*d/8,0.002,0.06,d/10);osc('square',mtof(sc[i%sc.length]+12+(i>3?12:0)),t+i*d/8,d/9,n)}},
  crt(t,d){const n=gn(music);env(n,t,0.004,0.16,d);const o=osc('triangle',3200,t,d,n);o.frequency.exponentialRampToValueAtTime(60,t+d);noise(t+d,0.12,'highpass',3000,0.25,1,music)},
  drop(t,d){const n=gn(music);env(n,t,0.01,0.2,d);const o=osc('sine',900,t,d,n);o.frequency.exponentialRampToValueAtTime(70,t+d)},
  slices(t,d){for(let i=0;i<6;i++)noise(t+i*d/6,d/9,'highpass',2500+i*900,0.26,2,i%2?hatPan:ohatPan)},
  stut(t,d){for(let i=0;i<8;i++)noise(t+i*d/8,d/12,'bandpass',900+(i%4)*700,0.3,1.5,music)},
  perc(t,v,f=320){const n=gn(music);env(n,t,0.002,0.3*v,0.14);const o=osc('sine',f,t,0.16,n);o.frequency.exponentialRampToValueAtTime(f*0.44,t+0.12)}, // also the fill toms
  sweep(t,dur){const s=noise(t,dur,'bandpass',300,0.3,2,music,true);s.n.gain.cancelScheduledValues(t);s.n.gain.setValueAtTime(0.001,t);s.n.gain.linearRampToValueAtTime(0.28,t+dur);s.n.gain.linearRampToValueAtTime(0,t+dur+0.03);s.fl.frequency.setValueAtTime(300,t);s.fl.frequency.exponentialRampToValueAtTime(9000,t+dur)},
  crash(t){rv(noise(t,1.5,'highpass',2500,0.32,0.7,music).n,0.3)},
  boom(t){const n=gn(music);env(n,t,0.003,0.9,0.9);const o=osc('sine',75,t,1,n);o.frequency.exponentialRampToValueAtTime(28,t+0.8)},
  click(t){noise(t,0.03,'highpass',3000,0.45,1,music);const n=gn(music);env(n,t,0.002,0.15,0.05);osc('square',1760,t,0.06,n)}
};
const SFX={
  play(type,f,f2,dur,vol){if(!AC)return;const t=AC.currentTime;const n=gn(sfxBus);env(n,t,0.004,vol,dur);const o=osc(type,f,t,dur,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur)},
  pick(i){const sc=track.scale,m=sc[i%sc.length]+12+(Math.floor(i/sc.length)%2)*12;this.play('triangle',mtof(m),0,0.18,0.3);this.play('square',mtof(m+12),0,0.06,0.05)},
  up(m){if(!AC)return;const t=AC.currentTime,r=track.scale[0]+12;[0,4,7,12].forEach((k,i)=>{const n=gn(sfxBus);env(n,t+i*0.045,0.004,0.22,0.15);osc('square',mtof(r+m+k),t+i*0.045,0.2,n)})},
  hit(){if(!AC)return;noise(AC.currentTime,0.45,'lowpass',900,0.8,1,sfxBus);this.play('sawtooth',220,45,0.4,0.35)},
  over(){this.play('sawtooth',440,35,1.1,0.3);this.play('square',220,20,1.2,0.12)},
  rank(){if(!AC)return;const t=AC.currentTime,r=track.scale[0];[0,7,12,19].forEach((k,i)=>{const n=gn(sfxBus);env(n,t+i*0.06,0.005,0.2,0.5);osc('sawtooth',mtof(r+k),t+i*0.06,0.55,n)})},
  ui(){this.play('triangle',1320,1980,0.08,0.18)},
  tick(){this.play('sine',2200,0,0.03,0.05)},
  pulse(q){if(!AC)return;const t=AC.currentTime,r=track.scale[5]||69;
    if(q===0){[0,7,12].forEach((k,i)=>{const n=gn(sfxBus);env(n,t+i*0.03,0.004,0.22,0.3);osc('sawtooth',mtof(r+k),t+i*0.03,0.35,n)});noise(t,0.3,'bandpass',5000,0.25,2,sfxBus)}
    else if(q===1){this.play('triangle',mtof(r+7),mtof(r+19),0.18,0.3);noise(t,0.15,'bandpass',3500,0.18,2,sfxBus)}
    else this.play('triangle',mtof(r-5),mtof(r-12),0.12,0.2)},
  conv(i){const sc=track.scale;this.play('sine',mtof(sc[i%sc.length]+24),0,0.09,0.09)},
  od(){if(!AC)return;const t=AC.currentTime,r=track.scale[0];[0,4,7,11,12,16,19,24].forEach((k,i)=>{const n=gn(sfxBus);env(n,t+i*0.04,0.004,0.18,0.25);osc('square',mtof(r+k),t+i*0.04,0.3,n)})},
  empty(){this.play('square',110,0,0.08,0.15)}
};
// ---------- sequencer ----------
const vel=(pat,i)=>{const c=pat&&pat[i];return c==='x'?1:c==='o'?0.55:0};
const PERC='...x.....x....x.';
const mus={step:0,next:0,t0:0,preview:false,stop:null};
// ---------- tape-stop wind-down: tempo stretches, pitch slides down, filter closes, volume fades ----------
const tapeK=t=>mus.stop?clamp((t-mus.stop.t0)/mus.stop.dur,0,1):0;
const tapeDet=t=>-1700*Math.pow(tapeK(t),1.25);
function windDown(dur){
  if(!AC||mus.stop)return;
  const t=AC.currentTime,lvl=state==='menu'&&mus.preview?'drop':null;
  mus.stop={t0:t,dur,lvl};
  music.gain.cancelScheduledValues(t);music.gain.setValueAtTime(Math.max(music.gain.value,0.0002),t);
  music.gain.linearRampToValueAtTime(music.gain.value*0.75,t+dur*0.55);music.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  musicLP.frequency.cancelScheduledValues(t);musicLP.frequency.setValueAtTime(20000,t);musicLP.frequency.exponentialRampToValueAtTime(220,t+dur);
  delayIn.gain.cancelScheduledValues(t);delayIn.gain.setValueAtTime(0.3,t);delayIn.gain.linearRampToValueAtTime(0.6,t+dur*0.5);
}
// restore the chain before new music starts
function musicReset(gain){
  if(!AC)return;const t=AC.currentTime;mus.stop=null;
  musicLP.frequency.cancelScheduledValues(t);musicLP.frequency.setValueAtTime(20000,t);
  delayIn.gain.cancelScheduledValues(t);delayIn.gain.setValueAtTime(0.3,t);
  music.gain.cancelScheduledValues(t);music.gain.setValueAtTime(gain,t);
  secG.gain.cancelScheduledValues(t);secG.gain.setValueAtTime(1,t);
}
// ---------- song form: every 32-beat phase is one 8-bar section ----------
// phase 0 intro, then verse · verse · drop · breakdown · drop 2 · boss drop, repeating
const SONG=['verse','verse','drop','break','drop2','boss'];
const secOf=p=>p<=0?'intro':SONG[p%6];
const DROP={drop:1,drop2:1,boss:1};
const SECLVL={intro:0.7,verse:0.78,break:0.85}; // drops play at 1
// force: a section name played in a loop (menu preview), without builds or fills
function playStep(step,t,force){
  if(step<0){if(step%4===0)I.click(t);return}
  if(track.swing&&step&1)t+=track.swing*SPB/4;
  const T=track,beat=step>>2,s=step&3,st=step%16,p=phaseOf(beat),ib=beat%PB,bar=ib>>2,pos=ib*4+s;
  const sec=force||secOf(p),next=force?sec:secOf(p+1),drop=!!DROP[sec],brk=sec==='break',intro=sec==='intro',verse=sec==='verse';
  const ch=T.prog[Math.floor(beat/4)%T.prog.length],last=!force&&bar===7,build=last&&!!DROP[next],cut=build&&ib>=30;
  // fill: drum fill over the last 2 beats when the next section is not a drop or the breakdown (those get a riser / downlifter)
  // cyc: how many times the song has looped; later loops vary the repeats. calm: the verse right after the boss drop
  const fill=last&&!build&&next!=='break'&&ib>=30,cyc=Math.floor(Math.max(0,p-1)/6),calm=verse&&p%6===0,hum=0.86+0.14*((Math.imul(step,2654435761)>>>0)%97)/97;
  let v,e;
  // section starts: crash, and a sub boom into every drop
  if(!force&&ib===0&&s===0&&p>0){I.crash(t);if(drop)I.boom(t)}
  if(ib===0&&s===0)secG.gain.setTargetAtTime(SECLVL[sec]||1,t,0.02);
  if(build&&ib===28&&s===0)secG.gain.setTargetAtTime(1,t,SPB*1.2); // the build swells up to drop level
  if(last&&!build&&ib===28&&s===0&&next==='break')I.down(t,4*SPB);
  // drums. The breakdown keeps a soft pulse so the beat stays readable for play
  const kickOn=!cut&&(!brk||bar>=4);
  if(kickOn&&(v=vel(brk?'x...x...x...x...':T.kick,st)))I.kick(t,v*(brk||intro&&bar<4?0.6:1),drop?0.14:brk||intro?0.6:0.38);
  if(build){if(ib>=30||s%2===0)I.snare(t,0.35+((ib-28)*4+s)/16*0.6);if(ib===28&&s===0)I.sweep(t,4*SPB)}
  else if(brk){if(bar>=2&&(v=vel('....x.......x...',st)))I.snare(t,0.45);if(bar===6&&s===0)I.snare(t,0.25+(ib-24)*0.06)}
  else if(fill){const k=(ib-30)*4+s;if(ib===31||s%2===0)I.snare(t,0.3+k*0.07);if(s%2)I.perc(t,0.8,[392,330,262,196][k>>1])}
  else if(!(intro&&bar<4)&&(v=vel(T.snare,st)))I.snare(t,v*0.9);
  if(drop&&!force&&ib===15&&s>=2)I.snare(t,0.25+s*0.08); // small pickup halfway through a drop
  if(brk&&bar<4){if(s===0)I.hat(t,0.5)}
  else if((v=vel(drop?T.hat2:T.hat,st)))I.hat(t,(intro?v*0.6:v)*hum);
  if(drop&&(v=vel(T.ohat,st)))I.ohat(t,v);
  if((sec==='drop2'||sec==='boss'||T.perc&&(drop||verse))&&!build&&(v=vel(T.perc||PERC,st)))I.perc(t,T.perc?v*0.7:v,T.perc?[320,392,262][(st>>1)%3]:320);
  // bass: boss drops wobble in eighths
  const bassOn=!cut&&!(intro&&bar<4)&&!(brk&&bar<4);
  if(bassOn){
    if(sec==='boss'){if(st%8===0)I.bass(t,ch[0]+T.bassOct,SPB*2*0.95,1,2/SPB)}
    else if((v=vel(drop?T.bass2:T.bass,st)))I.bass(t,ch[0]+T.bassOct+(T.bassJ?12*T.bassJ[st]:0),SPB/4*T.bassLen,v);
  }
  // harmony: pads everywhere (quieter in drops), supersaw chords in drops, arps in verses/intro/drop 2
  if(st===0&&beat%4===0&&!drop)I.pad(t,ch[1],4*SPB,brk?1.4:1);
  if(drop&&st===0)I.saw(t,ch[1],T.saw,sec==='boss'?1.15:1,sec==='drop'?(bar<1&&!cyc?2600:5200):6500,build?8:16);
  const arpOn=T.arp&&(verse||intro||sec==='drop2'||(brk&&bar>=4))&&(v=vel(T.arp,st));
  if(arpOn&&(!(intro||calm||drop)||s%2===0))I.pluck(t,ch[1][T.arpSeq[step%T.arpSeq.length]%4]+(T.arpOct||0),(drop?0.05:0.06)*v,intro?600+bar*500:brk?1800:4200,(step&1?0.4:-0.4));
  if((verse||drop)&&(v=vel(T.stab,st)))I.stab(t,ch[1],v);
  // melodies
  // signature transition cue on the last beat before a drop / breakdown
  if(!force&&last&&ib===31&&s===0){const tk=txFor(p+1);
    if(tk==='rewind')I.rewind(t,SPB);else if(tk==='stutter')I.stut(t,SPB);else if(tk==='shatter')I.glass(t+SPB);else if(tk==='pixel')I.blips(t,SPB);
    else if(tk==='crt')I.crt(t+SPB*0.5,SPB*0.5);else if(tk==='fall')I.drop(t+SPB*0.3,SPB*0.7);else if(tk==='slice')I.slices(t,SPB);
    else if(tk)I.whoosh(t+SPB*0.4,SPB*0.6)}
  if(build&&ib>=30)return;
  // drop 2 lifts its second half with an octave layer on the lead, the boss drop has it throughout;
  // from the second loop on, the first drop also gets chops on its second half
  if(drop&&(e=melody(T,'hook')[pos])){const d=e.l*SPB/4;I.lead(t,e.m,d,sec==='drop'?1:1.1,sec==='boss'||sec==='drop2'&&bar>=4?1:0);
    if(T.chop&&(sec!=='drop'||cyc&&bar>=4))I.chop(t,e.m+12,d,0.9,bar>>1)}
  if(sec==='drop2'&&(e=melody(T,'verse')[pos]))I.bell(t,e.m+12,e.l*SPB/4,0.5);
  if((verse||intro)&&(e=melody(T,'verse')[pos]))I.bell(t,e.m+(calm?12:0),e.l*SPB/4,intro?0.7:calm?0.8:1);
  if(verse&&p%6===1&&bar>=4&&(e=melody(T,'hook')[pos])&&T.chop)I.chop(t,e.m,e.l*SPB/4,0.5,0); // second verse teases the hook
  if(brk&&(e=melody(T,'hook')[pos]))I.bell(t,e.m,e.l*SPB/4,bar<4?0.8:1);
}
setInterval(()=>{
  if(!AC||paused)return;
  if(mus.stop){
    const S=mus.stop;if(AC.currentTime>S.t0+S.dur)return;
    tapeOn=true;
    while(mus.next<AC.currentTime+0.12&&mus.next<S.t0+S.dur){playStep(mus.step,mus.next,S.lvl);mus.next+=SPB/4*(1+3*tapeK(mus.next));mus.step++}
    tapeOn=false;return;
  }
  const live=state==='play',prev=state==='menu'&&mus.preview;
  if(!live&&!prev)return;
  while(mus.next<AC.currentTime+0.12){playStep(mus.step,mus.next,prev?'drop':null);mus.next+=SPB/4;mus.step++}
},25);
