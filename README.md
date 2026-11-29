[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/robiyal/fighting-game-20261129-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/robiyal/fighting-game-20261129-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# EMBER CLASH — Duel of the Lantern Smiths

A complete, original two-player fighting game for the make.fun bounty
`best-two-player-fighting-game-20261129-1200`. Two fighters on one screen,
health bars, moves with distinct reach and recovery, best-of-3 rounds, and
a winner at the end. Runs offline in a desktop browser from its own files.

## The fighters

- **BARA — Si Pandai Bara** (ember brawler): fast short-range jab, a heavy
  uppercut that launches, and the Ember Burst special.
- **TIRTA — Penombak Pasang** (tide spear-fighter): long-reach spear poke,
  a sweeping knockdown, and a Tide Wave projectile special.

## Three systems that lock together

1. **Spirit meter** — builds when you land hits, block, or take damage;
   spend 50 on a special, or save it for the next round (25 carries over).
2. **Range & recovery** — every move has its own reach, startup and
   recovery; whiffed heavies get punished, spacing is a real decision.
3. **Block & perfect block** — hold block to take chip damage only; block
   in the first 7 frames of an impact for a perfect block: no damage,
   bonus spirit, and a free counter window.

## Controls

- **P1 (Bara):** A/D move · W jump · S block · F jab · G uppercut · H special
- **P2 (Tirta):** ←/→ move · ↑ jump · ↓ block · , poke · . sweep · / special
- **Enter** start · **R** rematch · **M** mute · **T** back to demo

The title screen runs an AI-vs-AI attract mode, so the game is alive
before anyone touches a key.

## Layout

- `main.ts` — hands the entry in (copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json` via `vendor/makefun-game.ts`).
- `game/index.html` + `game/src/` — the game: `config` (numbers),
  `fighter` (state machine), `world` (match rules), `ai` (policy),
  `render` (canvas stage + fighters + HUD), `audio` (synthesized SFX),
  `input` (keyboard), `shots` (deterministic screenshot staging),
  `main` (loop), `random` (seeded RNG).
- `screenshots/` — 4 real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.

## Play it

Serve `game/` with any static server and open `index.html` in desktop
Chrome. Screenshots are staged deterministically with `?shot=cover|play|win|ko&seed=1`.
