// Pulsar - music tracks (data for the sequencer in audio.js)
'use strict';
// Patterns are one bar of 16th notes: 'x' = full hit, 'o' = soft hit, '.' = rest.
// prog: [bass root, [4 chord tones]] per bar. scale: notes for the generated lead.
// speed: entity speed multiplier so faster tempos stay fair in pixels per second.
const TRACKS=[
  {id:'neon',name:'Neon Drive',genre:'Trance',bpm:128,speed:1,hues:[188,318,32,268,150,60,205],
    prog:[[45,[57,60,64,69]],[41,[53,57,60,65]],[48,[55,60,64,67]],[43,[55,59,62,67]]],
    scale:[57,60,62,64,67,69,72,74,76],
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'ooxoooxoooxoooxo',
    bass:'..x...x...x...x.',bass2:'.xxx.xxx.xxx.xxx',bassWave:'sawtooth',bassLen:0.9,bassOct:0,
    arp:'xxxxxxxxxxxxxxxx',arpWave:'square',arpSeq:[0,1,2,3,2,1,3,2],arpOct:12,
    leadWave:'sawtooth',padWave:'triangle',kickTail:0.38},
  {id:'bit',name:'Bitstorm',genre:'Chiptune',bpm:140,speed:0.92,hues:[45,200,330,280,15,180,60],chip:true,
    prog:[[48,[60,63,67,72]],[44,[56,60,63,68]],[51,[58,63,67,70]],[46,[58,62,65,70]]],
    scale:[60,63,65,67,70,72,75,77,79],
    kick:'x.....x...x.....',snare:'....x.......x..o',hat:'x.x.x.x.x.x.x.x.',hat2:'xoxoxoxoxoxoxoxx',
    bass:'x.x.x.x.x.x.x.x.',bass2:'xxoxxxoxxxoxxxox',bassWave:'square',bassLen:0.7,bassOct:0,
    arp:'xxxxxxxxxxxxxxxx',arpWave:'square',arpSeq:[0,2,1,3,0,3,1,2],arpOct:24,
    leadWave:'square',padWave:'triangle',kickTail:0.2},
  {id:'deep',name:'Deep Current',genre:'House',bpm:122,speed:1.05,hues:[200,170,250,320,190,30,280],clap:true,
    prog:[[40,[55,59,62,64]],[36,[55,59,60,64]],[45,[55,57,60,64]],[47,[54,57,59,63]]],
    scale:[52,55,57,59,62,64,67,69,71],
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'.ox..ox..ox..oxo',ohat:'..x...x...x...x.',
    bass:'x..x..x...x..x..',bass2:'x..x..x.x.x..xox',bassWave:'sawtooth',bassLen:1.6,bassOct:0,
    stab:'..x..x....x..x..',arp:null,
    leadWave:'triangle',padWave:'sine',kickTail:0.35},
  {id:'hyper',name:'Hyperdrive',genre:'Drum & Bass',bpm:172,speed:0.74,hues:[25,210,280,45,160,250,190],reese:true,
    prog:[[38,[62,65,69,74]],[46,[58,62,65,70]],[41,[57,60,65,69]],[36,[55,60,64,67]]],
    scale:[62,65,67,69,72,74,77,79,81],
    kick:'x.........x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',hat2:'xxoxxxoxxxoxxxox',
    bass:'x.......x.....x.',bass2:'x.....x.x.....x.',bassWave:'sawtooth',bassLen:3,bassOct:-12,
    arp:'x..x..x...x..x..',arpWave:'triangle',arpSeq:[0,2,3,1],arpOct:12,
    leadWave:'sawtooth',padWave:'triangle',kickTail:0.3},
  {id:'solar',name:'Solar Wind',genre:'Synthwave',bpm:108,speed:1.18,hues:[300,20,260,190,230,45,170],bigSnare:true,vib:true,
    prog:[[42,[57,61,66,69]],[38,[57,62,66,69]],[45,[57,61,64,69]],[40,[56,59,64,68]]],
    scale:[54,57,59,61,64,66,69,71,73],
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'x.xxx.xxx.xxx.xx',
    bass:'x.x.x.x.x.x.x.x.',bass2:'xxxxxxxxxxxxxxxx',bassWave:'sawtooth',bassLen:0.8,bassOct:0,
    arp:'x.x.x.x.x.x.x.x.',arpWave:'sawtooth',arpSeq:[0,1,2,3,2,1],arpOct:12,
    leadWave:'sawtooth',padWave:'sawtooth',kickTail:0.4}
];
let track=TRACKS[0];
function setTrack(i){
  track=TRACKS[(i%TRACKS.length+TRACKS.length)%TRACKS.length];
  BPM=track.bpm;SPB=60/BPM;SPD=track.speed;
  if(typeof delayNode!=='undefined'&&delayNode)delayNode.delayTime.value=SPB*0.75;
}
const hueOf=p=>(track.hues[p%track.hues.length]+Math.floor(p/track.hues.length)*40)%360;
const dailyTrack=()=>today()%TRACKS.length;
const leadCache={};
function leadPat(p){
  const key=track.id+p;if(leadCache[key])return leadCache[key];
  const r=mulberry(p*977+track.bpm*31),sc=track.scale;let i=4;const a=[];
  for(let k=0;k<16;k++){if(r()<0.68){i=clamp(i+Math.round((r()*2-1)*2.2),0,sc.length-1);a.push(sc[i]+12)}else a.push(null)}
  a[0]=a[0]||sc[4]+12;return leadCache[key]=a;
}
