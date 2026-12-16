# Pulsar

A single-file neon rhythm arcade game (`index.html`, no build, no assets). Open it in a browser.

## Core loop
- **Move**: mouse / drag (touch) / arrow keys or WASD.
- **Pulse**: click / tap / Space. 3 charges, refill 1 per 2 beats.
- **Blue notes**: collect for score, combo and harmony (health).
- **Red shards**: hitting one costs 22 harmony and resets the multiplier. You lose only when harmony reaches 0.
- **Pulse gimmick**: shards inside a pulse turn gold, fly to you, and convert nearby shards in chain reactions.
- **Timing**: a white ring closes on every beat. Pulse on it: PERFECT (radius 230) > GREAT (165) > GOOD (95).
- **Overdrive**: PERFECT pulses fill the meter. When full: 8 beats of automatic perfect pulses and double score.

## Structure
- Music: synthesized live with WebAudio at 128 BPM (kick, bass, hats, snare, arp, lead, pad, build-up sweep, drop).
- Phases: 32 beats each. The last 4 beats build up (rewards only, countdown), then the drop. Each phase raises density, shard ratio and speed, and changes the palette.
- Procedural formations (seeded): burst, spiral, rain (with a note gap), snake (reward stream), bloom, comet (aimed). Telegraphed 1 beat ahead.
- Daily Run: same seed for everyone on the same date. Best scores are saved in localStorage.
- Ranks: D / C 8k / B 30k / A 80k / S 180k / SS 350k.

## Keys
M mute · P / Esc pause · R restart · Esc on results returns to the menu.
