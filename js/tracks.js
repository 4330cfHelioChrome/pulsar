// Pulsar - music tracks (data for the sequencer in audio.js)
'use strict';
// Patterns are one bar of 16th notes: 'x' = full hit, 'o' = soft hit, '.' = rest.
// prog: [bass root, [4 chord tones]] per bar. scale: notes for the generated lead.
// speed: entity speed multiplier so faster tempos stay fair in pixels per second.
// Song data. Each 32-beat phase is one 8-bar section of a song (see SONG in audio.js).
// Melodies are 8 bars of 16th steps (bars split by '|'): a hex digit = scale degree from `key`
// (0-6 first octave, 7-d next), '-' = hold the previous note, '.' = rest.
// hook: the drop melody (lead + chops). verse: the counter-melody for verses, intros and breakdowns.
// saw: rhythm of the supersaw chords in drops (each hit lasts until the next one).
const TRACKS=[
  {id:'neon',name:'Neon Drive',genre:'Melodic Trance',bpm:128,speed:1,hues:[188,318,32,268,150,60,205],
    key:57,mode:'minor',
    prog:[[45,[57,60,64,69]],[41,[53,57,60,65]],[48,[55,60,64,67]],[43,[55,59,62,67]]],
    scale:[57,60,62,64,67,69,72,74,76],
    hook: 'e.b.9.b.e--.d.b.|c.a.9.a.c--.b.a.|b.9.6.9.b--.c.b.|a--.8--.6-8-a---|e.b.9.b.e--.d.b.|c.a.9.a.c--.e.c.|d.b.9.b.d--.c.b.|a-b-a-8-6---8---',
    verse:'4-----7-9---7---|5-----7-9---a---|6-----9-b---9---|a-------8-------|4-----7-9---7---|5-----7-9---a---|6-----9-b---c---|a-------8---6---',
    saw:'x.xx.xx.x.xx.x.x',chop:true,
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'ooxoooxoooxoooxo',ohat:'..x...x...x...x.',
    bass:'..x...x...x...x.',bass2:'.xxx.xxx.xxx.xxx',bassWave:'sawtooth',bassLen:0.9,bassOct:0,
    arp:'xxxxxxxxxxxxxxxx',arpWave:'square',arpSeq:[0,1,2,3,2,1,3,2],arpOct:12,
    leadWave:'sawtooth',padWave:'triangle',kickTail:0.38},
  {id:'bit',name:'Bitstorm',genre:'Chip Electro',bpm:140,speed:0.92,hues:[45,200,330,280,15,180,60],chip:true,
    key:60,mode:'minor',
    prog:[[48,[60,63,67,72]],[44,[56,60,63,68]],[51,[58,63,67,70]],[46,[58,62,65,70]]],
    scale:[60,63,65,67,70,72,75,77,79],
    hook: '7.b.9.7.b.9.e---|c.9.7.9.c.d.c---|b.9.6.9.b.c.b-9-|a-8-6-8-a-b-d---|7.b.9.7.b.9.e---|c.9.7.9.c.d.c---|b.d.e.d.b.9.b-c-|d---b---a---8---',
    verse:'4..7..9.7..4..2.|5..7..9.c..9..7.|4..6..9.b..9..6.|3..6..8.a..8..6.|4..7..9.7..4..2.|5..7..9.c..9..7.|4..6..9.b..9..6.|a..8..6.3-------',
    saw:'x..x..x.x..x..x.',chordWave:'square',chop:false,
    kick:'x.....x...x.....',snare:'....x.......x..o',hat:'x.x.x.x.x.x.x.x.',hat2:'xoxoxoxoxoxoxoxx',
    bass:'x.x.x.x.x.x.x.x.',bass2:'xxoxxxoxxxoxxxox',bassWave:'square',bassLen:0.7,bassOct:0,
    arp:'xxxxxxxxxxxxxxxx',arpWave:'square',arpSeq:[0,2,1,3,0,3,1,2],arpOct:24,
    leadWave:'square',padWave:'triangle',kickTail:0.2},
  {id:'deep',name:'Deep Current',genre:'Future House',bpm:122,speed:1.05,hues:[200,170,250,320,190,30,280],clap:true,
    key:64,mode:'minor',
    prog:[[40,[55,59,62,64]],[36,[55,59,60,64]],[45,[55,57,60,64]],[47,[54,57,59,63]]],
    scale:[52,55,57,59,62,64,67,69,71],
    hook: '7--.6--.4---6---|7--.6--.4---2---|4--.3--.2---3-4-|1-------3---4---|7--.6--.4---6---|7--.6--.4---2---|4--.3--.4---7---|8-------a---8---',
    verse:'....7.......6...|....7.......4...|....4.......3...|....1...........|....7.......6...|....7.......4...|....4...3...2...|1---------------',
    saw:'..x..x....x..x..',chop:true,
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'.ox..ox..ox..oxo',ohat:'..x...x...x...x.',
    bass:'x..x..x...x..x..',bass2:'x..x..x.x.x..xox',bassWave:'sawtooth',bassLen:1.6,bassOct:0,
    stab:'..x..x....x..x..',arp:null,
    leadWave:'triangle',padWave:'sine',kickTail:0.35},
  {id:'prism',name:'Prism Fall',genre:'Future Bass',bpm:150,speed:0.86,hues:[330,200,270,40,180,300,220],
    key:65,mode:'major',
    prog:[[46,[57,62,65,69]],[48,[55,60,64,67]],[45,[57,60,64,67]],[50,[57,60,65,69]]],
    scale:[65,67,69,70,72,74,76,77,79],
    hook: '9-.9-.7-.5--4-5-|8-.8-.6-.4--1-4-|6-.6-.4-.2--4-6-|7---------5-7-9-|9-.9-.7-.5--4-5-|8-.8-.6-.4--1-4-|6-.6-.9-.b--9-6-|c-------b---9---',
    verse:'5---4---2-------|4---2---1-------|2---4---6-------|5---------------|5---4---2-------|4---2---1-------|2---4---6---9---|7---------------',
    saw:'x..x..x...x.x...',chop:true,
    kick:'x.........x.....',snare:'........x.......',hat:'..x...x...x...x.',hat2:'xoxoxoxoxoxoxoxo',
    bass:'x.....x...x.....',bass2:'x..x..x...x.x...',bassWave:'sawtooth',bassLen:1.4,bassOct:0,
    arp:'x.x.x.x.x.x.x.x.',arpWave:'triangle',arpSeq:[0,1,2,3],arpOct:12,
    leadWave:'sawtooth',padWave:'triangle',kickTail:0.35},
  {id:'hyper',name:'Hyperdrive',genre:'Liquid DnB',bpm:172,speed:0.74,hues:[25,210,280,45,160,250,190],reese:true,
    key:62,mode:'minor',
    prog:[[38,[62,65,69,74]],[46,[58,62,65,70]],[41,[57,60,65,69]],[36,[55,60,64,67]]],
    scale:[62,65,67,69,72,74,77,79,81],
    hook: '9-------7---4---|c-------9---7---|b-------9---6---|a-------8---a---|9-------7---4---|c-------d---c---|b---9---b---d---|e---------------',
    verse:'2---4---7---4---|2---5---7---5---|2---4---6---4---|1---3---6---3---|2---4---7---4---|2---5---7---5---|2---4---6---4---|1---3---6---8---',
    saw:'x...............',chop:true,
    kick:'x.........x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',hat2:'xxoxxxoxxxoxxxox',
    bass:'x.......x.....x.',bass2:'x.....x.x.....x.',bassWave:'sawtooth',bassLen:3,bassOct:-12,
    arp:'x..x..x...x..x..',arpWave:'triangle',arpSeq:[0,2,3,1],arpOct:12,
    leadWave:'sawtooth',padWave:'triangle',kickTail:0.3},
  {id:'solar',name:'Solar Wind',genre:'Synthwave',bpm:108,speed:1.18,hues:[300,20,260,190,230,45,170],bigSnare:true,vib:true,
    key:66,mode:'minor',
    prog:[[42,[57,61,66,69]],[38,[57,62,66,69]],[45,[57,61,64,69]],[40,[56,59,64,68]]],
    scale:[54,57,59,61,64,66,69,71,73],
    hook: '7-----4-2---4---|5-----4-2---0---|4-----2-4---6---|1-------3---6---|7-----4-2---4---|5-----7-9---7---|9-----7-6---4---|6-------8-------',
    verse:'2---------4-----|2---------0-----|4---------2-----|3---------1-----|2---------4-----|2---------0-----|4---------2-----|3-----1---------',
    saw:'x.......x.......',chop:false,
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'x.xxx.xxx.xxx.xx',
    bass:'x.x.x.x.x.x.x.x.',bass2:'xxxxxxxxxxxxxxxx',bassWave:'sawtooth',bassLen:0.8,bassOct:0,
    arp:'x.x.x.x.x.x.x.x.',arpWave:'sawtooth',arpSeq:[0,1,2,3,2,1],arpOct:12,
    leadWave:'sawtooth',padWave:'sawtooth',kickTail:0.4}
,
  // ---------- added with the packs ----------
  {id:'glass',name:'Glasswork',genre:'Progressive House',bpm:124,speed:1.03,hues:[210,160,40,300,190,250,20],clap:true,
    key:62,mode:'major',
    prog:[[47,[59,62,66,71]],[43,[59,62,67,71]],[50,[57,62,66,69]],[45,[57,61,64,69]]],
    scale:[62,64,66,67,69,71,73,74,76],
    hook: '5.7.9.7.5.7.9.c.|3.5.7.5.3.5.7.a.|4.7.9.7.4.7.9.b.|6-------4---8---|5.7.9.7.5.7.9.c.|3.5.7.5.3.5.7.a.|9.b.9.7.9.b.c.b.|8-------6---4---',
    verse:'5---------7-----|3---------5-----|4---------2-----|1-------4-------|5---------7-----|3---------5-----|4---------2-----|6-------8-------',
    saw:'..x...x...x...x.',chop:true,
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'xxoxxxoxxxoxxxox',ohat:'..x...x...x...x.',
    bass:'..x...x...x...x.',bass2:'xoxxxoxxxoxxxoxx',bassWave:'sawtooth',bassLen:0.9,bassOct:0,
    arp:'x.xxx.xxx.xxx.xx',arpWave:'triangle',arpSeq:[0,2,1,3],arpOct:12,
    leadWave:'sawtooth',padWave:'sine',kickTail:0.36},
  {id:'redline',name:'Redline',genre:'Big Room',bpm:128,speed:1,hues:[0,30,330,200,15,280,50],clap:true,
    key:65,mode:'minor',
    prog:[[41,[60,65,68,72]],[37,[61,65,68,73]],[44,[60,63,68,72]],[39,[58,63,67,70]]],
    scale:[65,68,70,72,75,77,80,82,84],
    hook: '7.7.b.7.9.7.4.7.|7.7.c.7.9.7.5.7.|6.6.b.6.9.6.4.6.|6.6.a.6.8.6.3.6.|7.7.b.7.9.7.4.7.|7.7.c.7.9.7.5.7.|6.6.b.6.9.6.4.6.|a.a.d.a.8---6---',
    verse:'0---2---4---2---|0---2---5---2---|2---4---6---4---|1---3---6---3---|0---2---4---2---|0---2---5---2---|2---4---6---4---|1---3---6---8---',
    saw:'x...x...x...x...',chop:false,
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'xoxoxoxoxoxoxoxo',ohat:'..x...x...x...x.',
    bass:'..x...x...x...x.',bass2:'..xx..xx..xx..xx',bassWave:'sawtooth',bassLen:0.8,bassOct:0,
    arp:'x.x.x.x.x.x.x.x.',arpWave:'square',arpSeq:[0,1,2,3],arpOct:12,
    leadWave:'sawtooth',padWave:'triangle',kickTail:0.42},
  {id:'static',name:'Static Bloom',genre:'Glitch Hop',bpm:105,speed:1.2,hues:[95,280,190,330,60,220,150],
    key:61,mode:'minor',
    prog:[[37,[61,64,68,73]],[45,[61,64,69,73]],[40,[59,64,68,71]],[47,[59,63,66,71]]],
    scale:[61,64,66,68,71,73,76,78,80],
    hook: '7..7..9.b..9.7..|7..7..9.c..9.7..|9..9..b.d..b.9..|a..a..8.6---8---|7..7..9.b..9.7..|7..7..9.c..9.7..|9.b.d.b.9.b.d---|d---a---8---6---',
    verse:'0.....2.4.......|0.....2.5.......|2.....4.6.......|1.....3.6.......|0.....2.4.......|0.....2.5.......|2.....4.6.......|1.....3.6---8---',
    saw:'x..x..x...x.....',chop:true,
    kick:'x.....x...x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',hat2:'x.xxx.xox.xxx.xo',
    bass:'x.....x...x.....',bass2:'x..x..x...x.x..x',bassWave:'sawtooth',bassLen:1.2,bassOct:0,
    arp:'x..x..x.x..x..x.',arpWave:'square',arpSeq:[0,2,3,1],arpOct:12,
    leadWave:'square',padWave:'triangle',kickTail:0.3},
  {id:'tide',name:'Low Tide',genre:'Chillwave',bpm:96,speed:1.28,hues:[185,215,160,250,30,200,300],clap:true,vib:true,
    key:63,mode:'major',
    prog:[[44,[60,63,67,70]],[43,[58,62,65,70]],[41,[60,63,65,68]],[46,[58,62,65,68]]],
    scale:[63,65,67,68,70,72,74,75,77],
    hook: '9-----7-5-------|8-----6-4-------|7-----5-3---5---|6---------------|9-----7-5---9---|8-----6-4---8---|7-----5-7---a---|9-------8-------',
    verse:'2.4.7.......4...|1.4.6.......4...|0.3.5.......3...|1.4.6.8.........|2.4.7.......4...|1.4.6.......4...|0.3.5.......3...|1.4.6.8.b-------',
    saw:'x.......x.......',chop:true,
    kick:'x...x...x...x...',snare:'....x.......x...',hat:'..x...x...x...x.',hat2:'x.x.x.x.x.x.x.x.',
    bass:'x.....x.........',bass2:'x.....x...x.....',bassWave:'triangle',bassLen:2,bassOct:0,
    stab:'...x.....x......',arp:null,
    leadWave:'triangle',padWave:'sine',kickTail:0.3},
  {id:'halcyon',name:'Halcyon',genre:'Melodic Dubstep',bpm:140,speed:0.92,hues:[260,200,320,170,230,40,290],reese:true,
    key:59,mode:'minor',
    prog:[[43,[62,67,71,74]],[50,[62,66,69,74]],[45,[61,64,69,73]],[47,[62,66,71,74]]],
    scale:[59,62,64,66,69,71,74,76,78],
    hook: 'c---9---7---9---|b---9---6---9---|a---8---6---8---|b-------d---b---|c---9---7---9---|b---d---b---9---|a---d---a---8---|e---------------',
    verse:'2-------5-------|2-------4-------|1-------3-------|2-------4-------|2-------5-------|2-------4-------|1-------3-------|2-------7-------',
    saw:'x.....x.....x...',chop:true,
    kick:'x.........x.....',snare:'........x.......',hat:'..x...x...x...x.',hat2:'x.xxx.xxx.xxx.xx',
    bass:'x.......x.......',bass2:'x.......x.....x.',bassWave:'sawtooth',bassLen:3,bassOct:0,
    arp:'x..x..x.x..x..x.',arpWave:'triangle',arpSeq:[0,1,2,3],arpOct:12,
    leadWave:'sawtooth',padWave:'triangle',kickTail:0.4},
  {id:'swim',name:'Night Swim',genre:'UK Garage',bpm:132,speed:0.97,hues:[200,280,170,320,220,60,250],clap:true,
    key:67,mode:'minor',
    prog:[[43,[58,62,65,69]],[39,[58,62,67,70]],[48,[58,63,67,70]],[50,[57,60,62,66]]],
    scale:[67,70,72,74,77,79,82,84,86],
    hook: '4.2..4.0..2.4...|4.2..4.0..2.5...|5.3..5.0..3.5...|4.3..1.4---3-1--|4.2..4.0..2.4...|4.2..4.0..2.5...|7.5..3.5..7.9...|8---4---1---4---',
    verse:'0-------2---4---|0-------2---4---|0-------3---5---|1-------3-------|0-------2---4---|0-------2---4---|0-------3---5---|1-------4-------',
    saw:'..x..x....x..x..',chop:true,
    kick:'x......x.x......',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',hat2:'.ox.xox..ox.xoxo',ohat:'..x...x...x...x.',
    bass:'x..x....x..x....',bass2:'x..x..x.x..x..x.',bassWave:'triangle',bassLen:1.5,bassOct:0,
    stab:'...x..x....x..x.',arp:null,
    leadWave:'square',padWave:'sine',kickTail:0.32}
];
// ---------- packs: groups of tracks, each with its own character ----------
const PACKS=[
  {id:'light',name:'FIRST LIGHT',sub:'melodic · bright',tracks:['neon','deep','prism','glass']},
  {id:'over',name:'OVERCLOCK',sub:'fast · heavy',tracks:['bit','hyper','redline','static']},
  {id:'glow',name:'AFTERGLOW',sub:'night · warm',tracks:['solar','tide','halcyon','swim']}
];
// signature transitions per track: [into a drop, into the breakdown] (see js/trans.js)
const TRACK_TX={neon:['tunnel','zoomout'],deep:['stretch','wave'],prism:['shatter','flip'],glass:['mirror','zoomout'],
  bit:['pixel','strobe'],hyper:['rewind','spin'],redline:['strobe','stretch'],static:['stutter','pixel'],
  solar:['rewind','flip'],tide:['wave','mirror'],halcyon:['spin','tunnel'],swim:['stutter','shatter']};
{const order=PACKS.flatMap(P=>P.tracks);
  TRACKS.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  for(const T of TRACKS){T.pack=PACKS.findIndex(P=>P.tracks.includes(T.id));T.tx=TRACK_TX[T.id]}}
const packOf=i=>TRACKS[i].pack;
let track=TRACKS[0];
function setTrack(i){
  track=TRACKS[(i%TRACKS.length+TRACKS.length)%TRACKS.length];
  BPM=track.bpm;SPB=60/BPM;SPD=track.speed;
  if(typeof delayNode!=='undefined'&&delayNode){delayNode.delayTime.value=SPB*0.75;delay2.delayTime.value=SPB*0.75}
}
const hueOf=p=>(track.hues[p%track.hues.length]+Math.floor(p/track.hues.length)*40)%360;
const dailyTrack=()=>today()%TRACKS.length;
// melody string -> per-step events {m: midi note, l: length in 16ths}
const SCALES={minor:[0,2,3,5,7,8,10],major:[0,2,4,5,7,9,11]};
const degNote=(T,d)=>T.key+12*Math.floor(d/7)+SCALES[T.mode][d%7];
const melCache={};
function melody(T,name){
  const k=T.id+'.'+name;if(melCache[k])return melCache[k];
  const src=(T[name]||'').replace(/[|\s]/g,''),ev=new Array(src.length).fill(null);
  for(let i=0;i<src.length;i++){const c=src[i];if(c==='-'||c==='.')continue;let l=1;while(src[i+l]==='-')l++;ev[i]={m:degNote(T,parseInt(c,16)),l}}
  return melCache[k]=ev;
}
