# Mochi's Twin Windows — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dianrh7-ai/spot-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dianrh7-ai/spot-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Entry for the make.fun bounty
["Make the best spot the difference game"](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
($100 across 50 paid places, entries close 16 December 2026 04:00 UTC).

## The game

Two pictures hang side by side — **ORIGINAL** and **THE TWIN** — but the twin
is lying. Small details have quietly changed: the crescent moon flipped, a
lantern burned out, the fish left its sign, Tama's tail curled the other way.
Click every difference, in either picture, before the clock runs out. Found
differences ring green on both pictures, and the big **STILL HIDING** counter
always says how many remain.

- **8 named scenes** — Rooftop Dawn, Fish Market, Lantern Alley, Rainy Pier,
  Cat Café, Moonlit Towers, Starlight Festival, Grand Twin Gala — with 5, 6,
  8, 9, 11, 12, 14 and 16 differences and a shrinking clock (95s down to 75s).
- **16 kinds of difference**: moon, stars, cloud, window, lantern, fish sign,
  cat tail, sail, chimney smoke, laundry, flower, tower clock, kite, tower
  flag, door wreath, Mochi's bow. Mochi names each one when you find it.
- **Three modes**: **Classic** against the clock; **Blitz** with 40% less
  time but double points and a faster fever; **Zen** with no clock and no
  wrong-click penalty.
- **Combo + FEVER**: fast finds multiply points up to x4, and a hot streak
  (4 finds, 3 in Blitz) ignites an 8-second FEVER that doubles everything.
- **Power-ups**: ❄ **Freeze** stops the clock for 6s, ◎ **Reveal** rings one
  difference free, ⛨ **Shield** forgives the next wrong click. One of each
  per scene, and clearing a scene earns another.
- **Sticker gallery**: every solved scene earns its sticker, shown between
  the windows and on the clear/final screens.
- **Hints**: 3 per scene, a glowing ring on both pictures, −150 points.
- **Wrong clicks cost 5 seconds** (8 in Blitz) and break your combo.
- **Star ratings** per scene, time bonuses, a final grade, pause and mute.
- The four cats — Mochi, Kiko, Suki, Tama — keep watch between the windows
  and comment on your hunting.
- Fully offline, no network, no assets: both pictures are drawn procedurally
  on canvas from one seed, so they are identical except where a difference
  flips a single detail. Sound is WebAudio synth.

## Controls

- **Mouse click** on either picture to claim a difference
- **F** freeze · **R** reveal · **S** shield · **H** hint
- **P** / **Esc** pause · **M** mute · **Enter** confirm

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Files

- `game/index.html`, `game/style.css` — page and HUD
- `game/src/data.js` — levels, palettes, the difference catalogue
- `game/src/scene.js` — procedural twin-picture renderer and the cats
- `game/src/main.js` — game state, input, HUD, screens, markers
- `game/src/sound.js` — WebAudio synth effects
- `game/src/shots.js` — screenshot staging (`?shot=play|feature|clear|title`)
- `main.ts` — hand-in program: copies `game/` and the four named screenshots
  to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — kit vendor file, copied unchanged
- `screenshots/` — four real 1280x720 renders; `1-blitz.jpg` is the cover
- `serve.ts`, `shots.json` — local play-test server and screenshot list

MIT licensed; see `LICENSE`.
