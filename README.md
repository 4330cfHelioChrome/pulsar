# Pulsar

A neon rhythm arcade game in plain HTML, CSS and JavaScript (no build step, no assets).

Play: https://4330cfheliochrome.github.io/pulsar/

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

## Files
- `index.html` - page shell; loads the CSS and scripts in order.
- `css/style.css` - full-screen canvas styling.
- `js/core.js` - canvas sizing, utilities, constants (tempo, phases, ranks).
- `js/audio.js` - WebAudio synth instruments, music sequencer, sound effects.
- `js/game.js` - run state, procedural formations, gameplay rules, input, update loop.
- `js/render.js` - sprites and all drawing (background, entities, HUD, menus).
- `js/main.js` - boot.
- `.github/workflows/pages.yml` - deploys the site to GitHub Pages on every push to `main`.

The scripts are classic (non-module) scripts that share globals, so their order in `index.html` matters.
They also run straight from `file://` without a server.

## Deploy
1. Repository Settings -> Pages -> Build and deployment -> Source: **GitHub Actions**.
2. Push to `main` (or run the workflow manually from the Actions tab).
