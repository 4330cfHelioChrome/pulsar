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
- In RUNNER, a spike hits only if you are in danger both when it reaches the ship and at the end of the late window (danger = on its rail, inside a pillar's reach, or heading toward its rail and past the middle). So a late flip that leaves in time is safe, flipping toward a spike's rail right after it has passed (to get ready for the next one) is safe, and you still can't hide mid-air by mashing.
- RUNNER rhythm: each bar uses a rhythm pattern (quarter, eighth and dotted notes; harder sets in later RUNNER phases), arranged in A A B A phrases so the 4-bar rhythm can be learned. Obstacles alternate rails, so the rule is simple: flip on the beat each obstacle reaches you. A flip up to ~170 ms late still clears it (it was ~90 ms, which punished players who react to what they see), and obstacles are at least 250 ms apart, so fast tracks drop half-beat runs. Notes sit on the rail you are on between flips.
- ORBIT is predictable: lasers fire only on beats 0 and 2 of each 8-beat cycle (only 0 in the first ORBIT phase), aimed exactly where you will be, with a 2-beat telegraph. Reverse before they fire. Rings leave the core on beat 4 and cross the orbit on beat 6, and a blue arc on the orbit marks where the gap will pass. Normal rings: keep going. From phase 6, every other ring shows a ⟲ mark: reverse on the next beat and you end up back in the gap. The inward rings and random laser offsets were removed.
- Bot check (100 s): a bot that follows these rules takes 0 hits in RUNNER and ORBIT (Neon Drive and Hyperdrive 172 BPM, up to phase 9). Idle and mash bots die in RUNNER. A bot with human-like timing (avg 30 ms late, σ 60 ms) takes 0-2 hits per RUNNER phase (it was 10-11), close to ORBIT. Bots that flip on the beat, up to ~140 ms late, 0.2 beat early, midway between spikes, or right after a spike passes all take 0 hits.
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
- Music: 24 melodic electronic tracks synthesized live with WebAudio (no audio files), grouped into 6 packs of 4. Each has a hand-written 8-bar hook and counter-melody over a 4-chord progression, and its own pair of transition effects (see Song transitions):

  | Pack | Track | Genre | BPM | Key / chords | Drop / breakdown transition |
  |---|---|---|---|---|---|
  | FIRST LIGHT (melodic, bright) | Neon Drive | Melodic Trance | 128 | A minor · Am F C G | tunnel / zoom out |
  | | Deep Current | Future House | 122 | E minor · Em7 Cmaj7 Am7 B7 | stretch / wave |
  | | Prism Fall | Future Bass | 150 | F major · Bbmaj7 C Am7 Dm7 | shatter / flip |
  | | Glasswork | Progressive House | 124 | D major · Bm G D A | mirror / zoom out |
  | OVERCLOCK (fast, heavy) | Bitstorm | Chip Electro | 140 | C minor · Cm Ab Eb Bb | pixel / strobe |
  | | Hyperdrive | Liquid DnB | 172 | D minor · Dm Bb F C | rewind / spin |
  | | Redline | Big Room | 128 | F minor · Fm Db Ab Eb | strobe / stretch |
  | | Static Bloom | Glitch Hop | 105 | C# minor · C#m A E B | stutter / pixel |
  | AFTERGLOW (night, warm) | Solar Wind | Synthwave | 108 | F# minor · F#m D A E | rewind / flip |
  | | Low Tide | Chillwave | 96 | Eb major · Abmaj7 Gm7 Fm7 Bb7 | wave / mirror |
  | | Halcyon | Melodic Dubstep | 140 | B minor · G D A Bm | spin / tunnel |
  | | Night Swim | UK Garage | 132 | G minor · Gm9 Ebmaj7 Cm7 D7 | stutter / shatter |
  | DEEP FIELD (hypnotic, space) | Umbra | Melodic Techno | 124 | E phrygian · Em C F Dm | iris / echo |
  | | Slow Orbit | Space Disco | 114 | C dorian · Cm7 F Ebmaj7 Bbmaj7 | warp / zoom out |
  | | Phosphor | Acid House | 130 | G harmonic minor · Gm Eb Cm D | power cut / pixel |
  | | Parallax | Psytrance | 142 | F# phrygian · F#m G D Em | echo / spin |
  | SIDE STREET (groove, swing) | Corner Store | Lo-fi House | 116 | Bb major · Ebmaj7 Dm7 Cm7 Bbmaj7 | rewind / power cut |
  | | Velvet Motor | Nu Disco | 120 | B dorian · Bm E A F#m7 | slice / mirror |
  | | Marble Run | Electro Swing | 124 | D harmonic minor · Gm Dm A Dm | free fall / flip |
  | | Sundial | Afro House | 122 | A dorian · Am7 Em7 G D | warp / wave |
  | REDSHIFT (hard, extreme) | Emberline | Hardstyle | 150 | D minor · Dm Bb C Am | shatter / iris |
  | | Switchblade | Neurofunk | 174 | C# phrygian · C#m D C#m Bm | slice / stutter |
  | | Comet Tail | Happy Hardcore | 166 | G major · G D Em C | tunnel / free fall |
  | | Zero Point | Hybrid Trap | 144 | C harmonic minor · Cm Fm Ab G | free fall / strobe |

  The menu shows one pack at a time as tabs (rows of 3) above its 4 tracks (click a tab, or ↑ / ↓).
  Each track has its own palette, entity speed (so fast tempos stay fair) and best score.
- Song form: every 32-beat phase is one 8-bar section of the song, so a run plays like a full track:

  | Phase | Section | What plays |
  |---|---|---|
  | 1 | INTRO | soft kick, filtered arp opening up, bell plays the counter-melody; bass joins at bar 5 |
  | 2, 7, 8, ... | VERSE | drums, bass, arp, bell counter-melody; the verse before a drop teases the hook with chops; the verse right after the boss is calmer (half-time arp, bell an octave up) |
  | 3, 9, ... | DROP | the hook on the lead, sidechained supersaw chords, full hats and bass, a snare pickup halfway; from the second loop on, chops join the second half |
  | 4, 10, ... | BREAKDOWN | no bass, pads and the hook on a bell; soft pulse (hats, then a quiet kick) keeps the beat readable |
  | 5, 11, ... | DROP 2 | drop + vocal chops on the hook + counter-melody an octave up + percussion + brighter chords; the lead gains an octave layer in its second half |
  | 6, 12, ... | BOSS DROP | drop 2 with a wobbling bass, heavier chords and the lead octave layer throughout (the CORE phase) |

  The last bar before a drop is a snare roll with a noise riser while the level swells up; the last bar before a breakdown is a downlifter; other section ends get a 2-beat snare and tom fill. Sections have their own level (intro 0.7, verse 0.78, breakdown 0.85, drops 1), so drops land about 3 dB louder than verses. The menu preview loops the drop.
- Melody format (`js/tracks.js`): 8 bars of 16th steps, `|` between bars; a hex digit is a scale degree from the track key (0-6, then 7-d an octave up), `-` holds, `.` rests. Modes: minor, major, dorian, phrygian, harmonic minor.
- Optional track flavours: `swing` (delays off-beat 16ths of the music; the beat you play to stays straight), `acid` (resonant 303-style bass), `hard` (kick driven through a tanh clipper), `bassJ` (octave jump per bass step), `perc` (own percussion pattern, also heard in verses).
- Instruments (`js/audio.js`): kick, snare/clap, hats (slightly humanized velocity), bass (saw, square, reese, wobble), pluck arp, chord stab, supersaw chords (2 detuned saws per chord tone on each side), lead (2 detuned voices panned slightly apart + sub; longer notes scoop up into pitch and grow a delayed vibrato; optional octave layer), vocal chop (saw through two vowel formants), FM bell, pads, toms, riser, downlifter.
- Mix and space:
  - **Master bus**: a gentle glue compressor (2:1, slow 20 ms attack so transients pass), makeup gain and a fast peak limiter (20:1, 1 ms attack). Drops sit around -16.5 dB RMS with peaks under -0.7 dBFS.
  - **Sidechain**: every kick dips the sidechain bus (chords, pads, reverb and delay returns) and the bass bus with a fast attack and an exponential release over about half a beat. Depth depends on the section: deep pumping in drops (to 0.14), lighter in verses (0.38), subtle in intros and breakdowns (0.6).
  - **Reverb**: one convolver with a generated stereo impulse (18 ms pre-delay, sparse early reflections, a 2.4 s tail that darkens over time), high-passed at 280 Hz so the low end stays clean. Sends: bell 0.6, pads 0.5, chops 0.4, lead 0.28, chords 0.22, arp 0.2, snare/clap 0.3-0.5, crash 0.3.
  - **Ping-pong delay**: dotted-eighth echoes, first left then right, with feedback; band-passed (320 Hz - 3.5 kHz) so repeats stay out of the bass and hats.
  - **Supersaw**: high-passed at 170 Hz so the chords leave the low end to kick and bass.
  - **Stereo**: chord voices split left/right, arp notes alternate sides, chops and open/closed hats sit off-centre; kick, bass and lead stay centred.
  - **Bass saturation**: the bass bus runs through a soft tanh waveshaper (2× oversampled) for warmth that carries on small speakers.
  - **Performance**: each instrument has a shared stereo bus with its delay/reverb sends made once, the supersaw chord is built once per bar and gated by volume automation, the lead's filter envelope runs on its shared bus filters (the lead is monophonic), and the arp plays eighths in drops, so busy patterns don't create hundreds of nodes. In a headless OfflineAudioContext test at 44.1 kHz the boss drop (the busiest section) renders at 3.1× realtime or faster (slowest: Velvet Motor). No AudioWorklet: native nodes are fast enough.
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
- **Icon buttons:** utility buttons are drawn line icons, with the name shown under them on hover: settings (gear), progress (rising bars), tutorial (?), sound on/off (speaker), share (tray with arrow, turns into a check mark with COPIED/SHARED). The menu row is `◂ NORMAL ▸` + gear + bars + ?; the pause screen has RESUME, MENU and a gear.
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

## Song transitions (`js/trans.js`)
Every track has two signature transitions: one into each drop (DROP, DROP 2, BOSS DROP) and one into the breakdown. It is armed 2 beats before the section boundary and drawn over the whole game view, in screen space, from a copy of the frame. The usual phase ripples are skipped when one plays.

| Effect | Window (beats around the boundary) | What happens |
|---|---|---|
| tunnel | -1 … +0.35 | nested zooming copies, then a zoom-blur burst |
| zoom out | 0 … +1.6 | the view snaps out to a 3×3 wall of screens and glides back |
| flip | -0.5 … +0.5 | the screen flips over like a card |
| spin | -0.5 … +0.75 | one full turn |
| shatter | -0.25 … +0.9 | the frame breaks into 40 shards that fly apart |
| stutter | -1 … +0.1 | frozen slices repeat like a skipping buffer |
| rewind | -1 … +0.2 | tape rewind: rolling picture, sheared bands, ◀◀ and a running timecode |
| pixel | -1 … +0.6 | mosaic down to big blocks and back |
| strobe | -1 … 0 | inverts on eighths (dims instead with flashes off) |
| stretch | -0.25 … +1.3 | squash and spring back |
| wave | -0.75 … +0.75 | sine ripple through 60 strips |
| mirror | -0.5 … +0.6 | kaleidoscope fold |
| power cut | -0.5 … +0.7 | an old tube switches off (picture, line, dot) and back on |
| iris | -0.75 … +0.6 | an eight-blade iris closes to a point and snaps open |
| slice | -0.75 … +0.5 | vertical strips slide a full screen in opposite directions |
| free fall | -0.5 … +0.9 | the screen tilts and drops out; the next one lands from above and bounces |
| echo | -1 … +0.75 | ghost images split apart and slam together |
| warp | -0.75 … +0.8 | rings of the picture twist around the centre and unwind |

Each has a matching sound in the last beat: tape squeal for rewind, gated stutter, glass break for shatter, bit blips for pixel, a falling chirp for power cut, a pitch drop for free fall, panned swishes for slice, a whoosh for the rest. Transitions are off in the demo and tutorial, and with Visual effects set to LOW.

## Music wind-down (tape stop)
- When the song stops (game over, or switching tracks in the menu) it does not cut off: tempo stretches, pitch slides down (more than an octave), a lowpass filter closes, echo swells and the volume fades. That takes 2.2 s at game over and 0.5 s on a track change.
- It is implemented in `js/audio.js` (`windDown`, `musicReset`): the scheduler keeps playing steps at a stretching interval while the `music → musicLP → compressor` chain closes. Retry, menu and new previews reset the chain.

## Boss phase: CORE
- Every 6th phase (phase 6, 12, ...) is a boss phase. A hexagonal CORE drifts in a figure-8 and fires beat patterns that rotate each bar: radial rings, spirals, an aimed fan with a ring of notes, and cross lines.
- Pulse **inside the dashed range circle** around the core to damage it: PERFECT 3, GREAT 2, GOOD 1 (overdrive auto-pulses deal 2). Touching the core body hurts.
- Core HP depends on difficulty (EASY 28 · NORMAL 40 · HARD 54). Break it for a bonus of 4000 × (phase+1) × multiplier; if it survives to beat 28 it escapes ("CORE ESCAPED").
- A segmented CORE health bar appears at the top centre.

## Difficulty
Chosen in the menu (`◂ NORMAL ▸`) or in settings; stored per run, with separate best scores and ghosts per difficulty.

| | EASY | NORMAL | HARD |
|---|---|---|---|
| Judgement windows | ×1.35 | ×1 | ×0.8 |
| Harmony lost per hit | 14 | 22 | 30 |
| Shard speed | ×0.86 | ×1 | ×1.12 |
| Formation density | ×0.72 | ×1 | ×1.25 |
| Score | ×0.75 | ×1 | ×1.35 |
| RUNNER rhythm set | one tier easier | normal | one tier harder |

## Progression (levels, unlocks, achievements)
- Each finished run gives XP = score/160 + 30 per phase + 40. Level L → L+1 needs 400 + 250·L XP. The menu shows a level badge (bottom right).
- All tracks are open from the start (no level locks). Levels unlock ship skins (Needle 3, Halo 5, Cross 7, Block 9, Star 12) and trails (Dots 4, Ribbon 8, Ladder 11).
- 22 achievements (ranks, chains, ×8, overdrives, clean RUNNER/ORBIT phases, CORE kills, daily streak, calibration...). They pop as toasts and are listed in **PROGRESS**.
- The results screen shows the XP gained, the level bar, new unlocks and new achievements.

## Ghost of best run
When a run sets a new best, your path and score are saved (8 samples per beat, per track + difficulty; the daily run has its own ghost). On the next run a dashed outline ship marked BEST replays that path, and the HUD shows `VS BEST ±n` (your score minus the ghost's at the same beat). Can be turned off in settings.

## Daily share card
The results screen has a **SHARE** button (Web Share on phones, clipboard elsewhere). The text has the rank, score, difficulty and one square per phase: ■ clean, ▣ cleared with a hit, □ where the run ended.

## Online ranking (`js/rank.js`)
- Boards: one per track and difficulty (24 × 3), and a Daily Run board per date and difficulty. Each player keeps only their best score per board.
- Open it with the podium icon in the menu (it starts on the selected track and difficulty) or on the results screen (it starts on that run's board). In the overlay: ← / → track, ↑ / ↓ difficulty, Tab switches TRACKS / DAILY. It shows the top of the board, your own row (highlighted, also when you are below the visible list) and the player count.
- No login: the first time, SET NAME asks for a 2-12 character nickname (any language). A random device id is stored in localStorage; changing the name renames all of your entries. A run finished before you set a name is submitted once you set one.
- After each run the results screen shows `ONLINE RANK #n`, or `OFFLINE · NOT RANKED` when the server can't be reached; the game itself never waits for the network. Demo and tutorial runs are not submitted.
- Backend: Supabase (Postgres). Table `pulsar_scores` has row level security on and no direct access; the browser only calls two functions through the REST API with the public publishable key:
  - `pulsar_submit(device, name, board, track, diff, day, score, phase)` keeps the best score per device and board and returns its rank;
  - `pulsar_board(device, board, track, diff, day, limit)` returns the top rows (up to 100) plus the caller's row.
- Checks on the server: name length and no control characters, a known board and difficulty, the daily date within ±2 days of today, and score at most 1,000,000 per phase reached. Scores are sent by the client, so a determined cheater could still post a fake score; entries can be removed in the Supabase dashboard.

## Settings
Difficulty, music volume, effect volume, visual effects (OFF / LOW / FULL post effects), screen shake, flashes and inversion (off = no white flashes, no frame inversion, no glitch or ripple), ghost, ship skin, trail, audio offset (±5 ms steps). Also opens from the pause screen. Stored in `localStorage` (`pulsar.cfg`).

## Calibration (judgement offset)
SETTINGS → CALIBRATE plays a click every 0.5 s. Tap / click / Space on each click; the first 4 are ignored, then the median of your offsets is shown on an EARLY–LATE timeline. SAVE stores it (rounded to 5 ms) as the audio offset, which is subtracted from every pulse's timing before judging. Use it if PERFECTs feel early or late (Bluetooth audio usually needs +100 ms or more).

## Tutorial
Starts automatically on the first PLAY (or from the menu / settings). Five short steps on Neon Drive with no damage: MOVE (collect rings), PULSE (4 GOOD or better on the beat), CONVERT (turn shards into points), RUNNER (flip gravity), ORBIT (reverse before the laser). A card at the bottom shows the goal and progress; SKIP ends it.

## PWA (install / offline)
- `manifest.webmanifest`: name, fullscreen display, #090909 colours, icons (SVG, 192, 512, maskable 512).
- `sw.js`: precaches every file; stale-while-revalidate for the site and Google Fonts, so the game runs offline after the first visit. The deploy workflow replaces `__BUILD__` in `sw.js` with the commit id so each release gets a fresh cache.
- Registered from `js/main.js` (only over http/https).

## Input notes
- Clicks/taps are mapped through the canvas's real on-screen box, so buttons hit correctly on mobile browsers whose toolbars change the viewport height.
- On the results and pause screens only the buttons react to clicks/taps (Space = retry/resume, Esc = menu), so a stray tap never restarts a run.
- Touch: the first finger steers (relative drag); extra fingers only pulse and never move the ship.
- Camera zoom/punch effects apply to the background layer only; the ship always stays exactly under the cursor.

## Keys
Menu: ← / → change track, ↑ / ↓ change pack, Space play, D daily run, Esc closes settings/progress/ranking. Calibration: Space taps. In game: M mute · P / Esc pause · R restart · Esc on pause/results returns to the menu.

## Files
- `index.html` - page shell; loads the CSS and scripts in order, favicons, manifest.
- `manifest.webmanifest`, `sw.js` - PWA manifest and offline service worker.
- `img/` - favicon (SVG, 32 px PNG, 180 px apple-touch icon) and app icons (192, 512, maskable 512).
- `css/style.css` - full-screen canvas styling.
- `js/core.js` - canvas sizing, utilities, constants (phases, ranks, timing windows).
- `js/post.js` - post effects (bleed, echo trails, inversion ripples) and screen transitions, with automatic quality steps.
- `js/theme.js` - SIGNAL theme: palette, fonts, text helpers, frames, buttons, tags, hatching, grain, oscilloscope line, inversion.
- `js/meta.js` - settings, difficulty table, profile/XP/levels, unlocks (skins, trails, tracks), achievements, ghost recording, share text.
- `js/trans.js` - per-track song transitions (tunnel, zoom out, flip, spin, shatter, stutter, rewind, pixel, strobe, stretch, wave, mirror, power cut, iris, slice, free fall, echo, warp).
- `js/boss.js` - CORE boss phase: movement, beat patterns, damage, HUD bar.
- `js/tutorial.js` - five-step tutorial.
- `js/rank.js` - online leaderboards: device id and nickname, score submission, the RANKING overlay.
- `js/screens.js` - settings, progress and calibration overlays, achievement toasts.
- `js/tracks.js` - the 24 music tracks as data (melodies, chords, drum patterns, palettes), packs, per-track transitions, melody parser and track switching.
- `js/audio.js` - WebAudio synth instruments, song-form sequencer, spectrum analyser, sound effects.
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
