# Pulsar

A neon rhythm arcade game in plain HTML, CSS and JavaScript (no build step, no assets).

Play: https://4330cfheliochrome.github.io/pulsar/

## Modes (switch at every phase drop through a portal)
| Mode | Phase | Control | Hazards |
|---|---|---|---|
| DRIFT | 1, 4, 7… | move freely, tap to pulse | beat-synced bursts, spirals, rains, comets |
| RUNNER | 2, 5, 8… | tap to flip gravity between two rails | spikes and tall pillars on rhythm patterns: rails alternate, so every obstacle is one flip on its beat |
| ORBIT | 3, 6, 9… | ship circles the core, tap to reverse | laser spokes on fixed beats aimed where you will be, shard rings whose gap is marked on the orbit |

- RUNNER and ORBIT are one-tap modes: every tap always performs the move; a tap that is also on the beat (GOOD or better) fires a pulse too. Rapid tapping still moves the ship but never pulses.
- The RUNNER lane is a scrolling beat grid (bar lines brighter), so obstacles read like notes on a score; spectrum columns grow out of the rails.
- In RUNNER, flipping *toward* a spike's rail counts as being on it, so you can't hide mid-air by mashing.
- RUNNER rhythm: each bar uses a rhythm pattern (quarter, eighth and dotted notes; harder sets in later RUNNER phases), arranged in A A B A phrases so the 4-bar rhythm can be learned. Obstacles alternate rails, so the rule is simple: flip on the beat each obstacle reaches you. A flip up to ~90 ms late still clears it. Notes sit on the rail you are on between flips.
- ORBIT is predictable: lasers fire only on beats 0 and 2 of each 8-beat cycle (only 0 in the first ORBIT phase), aimed exactly where you will be, with a 2-beat telegraph. Reverse before they fire. Rings leave the core on beat 4 and cross the orbit on beat 6, and a blue arc on the orbit marks where the gap will pass. Normal rings: keep going. From phase 6, every other ring shows a ⟲ mark: reverse on the next beat and you end up back in the gap. The inward rings and random laser offsets were removed.
- Bot check (100 s): a bot that follows these rules takes 0 hits in RUNNER and ORBIT (Neon Drive and Hyperdrive 172 BPM, up to phase 9). Idle and mash bots die in RUNNER.
- At each portal, leftover shards turn into gold notes that fly to you.
- Bot check (100 s): idle and mashing die in phase 2; a bot that reacts to hazards on the beat survives all 6 phases.

## Core loop
- **Move**: mouse / drag (touch) / arrow keys or WASD.
- **Pulse**: click / tap / Space. 3 charges, refill 1 per 2 beats.
- **Blue notes**: collect for score, combo and harmony (health).
- **Red shards**: hitting one costs 22 harmony and resets the multiplier. You lose only when harmony reaches 0.
- **Pulse gimmick**: shards inside a pulse turn gold, fly to you, and convert nearby shards in chain reactions.
- **Timing**: a white ring closes on every beat. Pulse on it: PERFECT > GREAT > GOOD > MISS (see below).
- **Overdrive**: your own PERFECT/GREAT pulses fill the meter. When full: 8 beats of automatic pulses and double score.

## Structure
- Music: 5 tracks synthesized live with WebAudio by a pattern sequencer (no audio files):

  | Track | Genre | BPM | Flavour |
  |---|---|---|---|
  | Neon Drive | Trance | 128 | rolling offbeat bass, square arps |
  | Bitstorm | Chiptune | 140 | square-wave bass/leads, short noise drums |
  | Deep Current | House | 122 | claps, open hats, chord stabs |
  | Hyperdrive | Drum & Bass | 172 | two-step breaks, detuned reese bass |
  | Solar Wind | Synthwave | 108 | big snare with echo, vibrato lead |

  Each track has its own palette, entity speed (so fast tempos stay fair) and best score. Layers are added per phase (kick/bass → snare/arp → full hats/bass → lead → percussion).
- Phases: 32 beats each. The last 4 beats build up (rewards only, countdown), then the drop. Each phase raises density, shard ratio and speed, and changes the palette.
- Procedural formations (seeded): burst, spiral, rain (with a note gap), snake (reward stream), bloom, comet (aimed). Telegraphed 1 beat ahead.
- Daily Run: same seed and track for everyone on the same date. Best scores are saved per track in localStorage.
- Timing windows are in milliseconds, so every tempo feels the same: PERFECT ±40 ms (radius 230), GREAT ±75 ms (160), GOOD ±110 ms (100), otherwise MISS.
- A MISS fizzles (converts nothing), halves the combo and locks pulsing for 0.75 beat. Pressing again during the cooldown is "TOO FAST": no pulse, the lock extends and the overdrive meter drains, so mashing scores almost nothing.
- Presses are judged at the input event's own timestamp against the audio output clock (`getOutputTimestamp`), not at the next frame.
- Overdrive auto-pulses every beat for 8 beats but those pulses never refill the meter, so it always ends.

Measured with bots over 80 s: doing nothing ~4k, mashing ~4k, random tapping ~60k, on-beat tapping ~300k+.
- Ranks: D / C 8k / B 30k / A 80k / S 180k / SS 350k.

## Favicon
- `img/favicon.svg` (neon pulsar ring), `img/favicon-32.png` and `img/apple-touch-icon.png` (180 px, rendered from the SVG). The Pages workflow copies `img/`.

## Visuals
- Live audio spectrum (WebAudio AnalyserNode) drives the edge equalizer bars, the logo ring, the camera zoom and the nebula brightness.
- 3D starfield that warps in Overdrive, drifting nebula clouds, tunnel rings, vignette and scanlines.
- Telegraphs: point attacks show a reticle with a countdown arc; edge attacks (rain, comet) flash a warning band on that edge.
- Chain lightning between converted shards, shard motion trails, ship thruster particles, red edge pulse at low harmony.
- Menu: beat-bouncing logo, track carousel with live preview (click anywhere to hear the selected track), how-to-play strip.
- Glass-panel HUD: segmented harmony bar, overdrive meter, multiplier ring, phase progress, now-playing panel. Narrow/portrait screens get a compact layout (the mode chip moves under the harmony panel).
- Typography: **Unbounded** (headlines, numbers) + **Sora** (UI text) from Google Fonts. Small caps labels are letter-spaced, large text gets a soft drop shadow, headlines have a chromatic split with a gradient face, and score popups have a glowing outline. Track names, banners and result numbers shrink to fit their space.

## Music wind-down (tape stop)
- When the song stops (game over, or switching tracks in the menu) it does not cut off: tempo stretches, pitch slides down (more than an octave), a lowpass filter closes, echo swells and the volume fades. That takes 2.2 s at game over and 0.5 s on a track change.
- It is implemented in `js/audio.js` (`windDown`, `musicReset`): the scheduler keeps playing steps at a stretching interval while the `music → musicLP → compressor` chain closes. Retry, menu and new previews reset the chain.

## Input notes
- Clicks/taps are mapped through the canvas's real on-screen box, so buttons hit correctly on mobile browsers whose toolbars change the viewport height.
- On the results and pause screens only the buttons react to clicks/taps (Space = retry/resume, Esc = menu), so a stray tap never restarts a run.
- Touch: the first finger steers (relative drag); extra fingers only pulse and never move the ship.
- Camera zoom/punch effects apply to the background layer only; the ship always stays exactly under the cursor.

## Keys
Menu: ← / → change track, Space play, D daily run. In game: M mute · P / Esc pause · R restart · Esc on pause/results returns to the menu.

## Files
- `index.html` - page shell; loads the CSS and scripts in order, favicons.
- `img/` - favicon (SVG, 32 px PNG, 180 px apple-touch icon).
- `css/style.css` - full-screen canvas styling.
- `js/core.js` - canvas sizing, utilities, constants (phases, ranks, timing windows).
- `js/tracks.js` - the 5 music tracks as data (patterns, chords, palettes) and track switching.
- `js/audio.js` - WebAudio synth instruments, pattern sequencer, spectrum analyser, sound effects.
- `js/modes.js` - DRIFT/RUNNER/ORBIT: mode switching, positioning, track-driven obstacle generation, collisions, demo pilot, mode drawing.
- `js/game.js` - run state, DRIFT formations, gameplay rules, menu preview, input, update loop.
- `js/render.js` - sprites, overlays, starfield, background, entities, player and effects.
- `js/ui.js` - HUD, menu, results and pause screens, frame loop.
- `js/main.js` - boot.
- `.github/workflows/pages.yml` - deploys the site to GitHub Pages on every push to `main`.

The scripts are classic (non-module) scripts that share globals, so their order in `index.html` matters.
They also run straight from `file://` without a server.

## Deploy
1. Repository Settings -> Pages -> Build and deployment -> Source: **GitHub Actions**.
2. Push to `main` (or run the workflow manually from the Actions tab).
