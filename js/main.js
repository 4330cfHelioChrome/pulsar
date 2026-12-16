// Pulsar - boot
'use strict';
resize();
setTrack(selTrack);
fx.hue=hueOf(0);
startDemo();
// small hook for automated tests; harmless for players
window.__pulsar={info:()=>run&&{state,phase:run.phase,score:Math.round(run.score),hp:run.hp,mult:run.mult,ents:run.ents.length,beat:+run.beat.toFixed(1),track:track.id},
  pulse:()=>state==='play'&&doPulse(run,false,(clockSec()-run.t0)/SPB),beat:()=>run&&run.beat,state:()=>state};
requestAnimationFrame(frame);
