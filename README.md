# Pulsar

A monochrome rhythm arcade game in plain HTML, CSS and JavaScript (no build step, no assets).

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
- At each portal, leftover shards turn into reward pluses that fly to you.
- Bot check (100 s): idle and mashing die in phase 2; a bot that reacts to hazards on the beat survives all 6 phases.

## Core loop
- **Move**: mouse / drag (touch) / arrow keys or WASD.
- **Pulse**: click / tap / Space. 3 charges, refill 1 per 2 beats.
- **Blue notes**: collect for score, combo and harmony (health).
- **Red shards**: hitting one costs 22 harmony and resets the multiplier. You lose only when harmony reaches 0.
- **Pulse gimmick**: shards inside a pulse become reward pluses, fly to you, and convert nearby shards in chain reactions.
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
- `img/favicon.svg` (monochrome ship mark: ink diamond in a crosshair), `img/favicon-32.png` and `img/apple-touch-icon.png` (180 px, rendered from the SVG). The Pages workflow copies `img/`.

## Theme: SIGNAL (monochrome)
The whole game uses one ink (`#eceae4`) on one paper (`#090909`). No hue anywhere. Defined in `js/theme.js`.
- **Meaning by form, not colour:** hazards (shards, spikes, pillars, lasers) are *solid ink*. Shards are large solid darts pointing where they fly; notes are thin empty rings. Safe things (notes, ring gaps) are *outlines*. Converted shards are bold plus signs in a square. Warnings (edge attacks, laser lanes, runner walls) are *45° hatching*.
- **Judgements look different, not just read different:**

  | Judgement | Popup | Pulse ring |
  |---|---|---|
  | PERFECT | big inverted block that pops up | two solid rings |
  | GREAT | outlined box | one solid ring |
  | GOOD | plain text | dashed ring |
  | MISS | dim struck-through text that shakes and sinks | short dotted fizzle |
  | EMPTY / TOO FAST | dashed box with ∅ / !! | none |
- **Emphasis by inversion:** during Overdrive the whole frame inverts (paper becomes ink), and it flashes inverted on a hit and on each phase drop. PERFECT pops up as an inverted tag.
- **Type:** **Syne** 800 for display (logo, banners, ranks, track names) and **JetBrains Mono** for numbers, letter-spaced caps labels and body text (Google Fonts).
- **Layout:** Swiss-style hairlines, corner-bracket frames, index numbers (01 / 02 / 03), rectangular buttons (primary = ink block with an arrow, secondary = hairline; hover inverts). No rounded glass panels or gradients.
- **Menu:** no top bar (removed). The left column has the logo with a live oscilloscope line, tagline, PLAY / DAILY RUN and a mode legend. The right column is a track table (index, name, genre, BPM, best); the selected row is an inverted block. Phones stack the same parts.
- **HUD:** beat ticks along the top edge (phase progress), mono score and best, multiplier with a combo hairline, a 20-segment harmony bar and an overdrive line, a mode tag (`02 RUNNER`) and now playing in the bottom left.
- **Results:** a large rank letter with a progress line to the next rank, score count-up, NEW BEST tag and a stats table with dotted leaders.
- **World:** dot grid, hairline tunnel, dust specks, spectrum tick rows, film grain and vignette. Low harmony closes the frame in with a pulsing black edge and heavier grain. The ship is a paper diamond with an ink rim, and the beat guide is a closing square.
- **Runner:** a numbered bar grid like a score, hatched walls outside the lane, and a marker on the judgement line for the next obstacle to flip for.
- **Orbit:** an ink core with a spectrum crown, a double hairline orbit with beat ticks, hatched laser lanes with a countdown, and an outlined bracket for the ring gap.

## Mode change banner
- When the mode changes mid-run, only the mode name shows, smaller (between two short rules, upper third of the screen). The phase name and mode hint are no longer shown during play; the hints stay in the menu legend.

## Post effects and transitions (`js/post.js`)
- **Bleed:** each frame is shrunk to 1/4 and 1/16 size and added back, so ink glows into the paper. The glow breathes with the bass, pulses and flashes, and is stronger in Overdrive.
- **Echo trails:** a fading small copy of recent frames is zoomed out from the centre and laid over the new frame, so shapes stream outward. It is strong during Overdrive and drops, light in the menu, and decays so it never builds up.
- **Inversion ripples:** expanding rings that invert whatever they cross:

  | Event | Ripple |
  |---|---|
  | PERFECT | small |
  | Hit | medium |
  | Chain of 12+ | large |
  | Overdrive start | full screen |
  | Phase drop | triple wave |
  | Game over | full screen |
- **Transitions:**

  | Change | Transition |
  |---|---|
  | Start a run | blinds (12 bands peel open) |
  | Game over | shutter (two plates slam shut, then part) |
  | Back to menu | iris (circle opens from the centre) |
  | Track change in the menu | slice (slanted slices sweep away) |
- **Performance:** the full-resolution frame is read once per frame; everything else uses small buffers. Quality steps down automatically (full → bleed only → off) when frames are slow and comes back when they are fast again.
- Fixed: before a run starts (negative beats) the game counted as being in Overdrive, so the screen inverted during the count-in.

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
- `js/post.js` - post effects (bleed, echo trails, inversion ripples) and screen transitions, with automatic quality steps.
- `js/theme.js` - SIGNAL theme: palette, fonts, text helpers, frames, buttons, tags, hatching, grain, oscilloscope line, inversion.
- `js/tracks.js` - the 5 music tracks as data (patterns, chords, palettes) and track switching.
- `js/audio.js` - WebAudio synth instruments, pattern sequencer, spectrum analyser, sound effects.
- `js/modes.js` - DRIFT/RUNNER/ORBIT: mode switching, positioning, track-driven obstacle generation, collisions, demo pilot, mode drawing.
- `js/game.js` - run state, DRIFT formations, gameplay rules, menu preview, input, update loop.
- `js/render.js` - background, dust, entities, player, effects and overlays in the monochrome style.
- `js/ui.js` - HUD, menu, results and pause screens, frame loop.
- `js/main.js` - boot.
- `.github/workflows/pages.yml` - deploys the site to GitHub Pages on every push to `main`.

The scripts are classic (non-module) scripts that share globals, so their order in `index.html` matters.
They also run straight from `file://` without a server.

## Deploy
1. Repository Settings -> Pages -> Build and deployment -> Source: **GitHub Actions**.
2. Push to `main` (or run the workflow manually from the Actions tab).
