# Lumen Harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lblanda/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lblanda/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game built for the
[make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).
It runs in a desktop browser from its own static files, with no network
request and no build step.

## The game

You are the Keeper of the Last Lantern, gliding along the bottom of a night
sky. Light motes drift down — catch them in your lantern's glow to score.
Dark gloom wisps drift down too — touch one and you lose a lantern.

- **Catch the light** — every mote is worth 10 points, more as your combo grows.
- **Chase the risk** — golden sun motes pay 5× but fall fast, right beside the glooms.
- **Build the combo** — consecutive catches raise the multiplier up to ×8; it fades
  if you stop catching and breaks outright on a gloom hit.
- **Spend the gifts** — a starshield absorbs one hit; slowfall slows the whole sky.
- **Dash** — Space or click gives a burst of speed to reach a mote you would miss.
- **Waves** — each wave falls faster, carries more glooms, and blows sideways wind.

Score at the top, lantern lives in the top-left corner, wave number top-right,
and a game over that shows the final score. R restarts instantly.

## Play it

```sh
node serve.ts
```

then open http://localhost:8080. Keyboard: ← → or A/D to glide, Space to dash,
R to restart, P to pause, M to mute. Mouse steers too; click dashes.

All sounds are synthesised with WebAudio at play time — the game ships no
audio files, and it makes no network request.

## Layout

- `game/index.html` — the page; `game/css/style.css` — page chrome
- `game/js/main.js` — boot, game loop, title / play / game-over flow
- `game/js/state.js` — score, lives, wave, combo, the run's state
- `game/js/entities.js` — how motes, glooms and pickups move and collide
- `game/js/spawner.js` — wave patterns, fall speeds, wind gusts
- `game/js/render.js` — the night sky, the lantern, the HUD
- `game/js/input.js` — keyboard and mouse
- `game/js/audio.js` — synthesised sound effects
- `game/js/shots.js` — the staged screenshot scenes (`?shot=title|play|storm|end`)
- `game/js/random.js` — seeded random numbers for reproducible scenes
- `screenshots/` — four real renders of the game, taken in headless Chromium
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the kit's `buildDossier`

## Referral

Referral code: `3zwarjv0`
