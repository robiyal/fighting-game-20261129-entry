[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/robiyal/fighting-game-20261129-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/robiyal/fighting-game-20261129-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# EMBER CLASH — Duel of the Lantern Smiths

A complete, original two-player fighting game for the make.fun bounty
`best-two-player-fighting-game-20261129-1200`. Two fighters on one screen,
health bars, moves with distinct reach and recovery, best-of-3 rounds, and
a winner at the end. Runs offline in a desktop browser from its own files.

## V2 — Ronde 3 (30 Nov 2026)

V2 keeps V1's arena, fighters and three systems, and fixes the four
defects Ronde 1 exposed at 300px: the fighters merged into one blob, the
PERFECT! callout was unreadable, the K.O. banner collided with its own
ghost text, and the downed fighter read as a flat box. Two new layers:
a poster-style cover (two separated silhouettes, speed lines, one giant
"BRAK!" banner) and a fourth system, the comeback meter (see below).
Ronde 1: rank 1.025 / 4.916, win rate 58,46%.

## V3 — Ronde 3 (30 Nov 2026, varian B "DUEL SINEMATIK")

Ronde 2: V2 rank 425 / 5.396, win rate 52,5% — rank naik hanya karena
field bertambah 480 entri lemah; kekuatan pairwise justru turun. V2's
cover poster kemungkinan merugikan kriteria 1 juri (terbaca sebagai
poster, bukan game fighting yang sedang dimainkan). V3 membalik
pendekatan: BUKAN poster yang dipasang di atas game, melainkan game-nya
sendiri yang digambar sebagai rangkaian frame poster.

- **Petarung siluet penuh** — badan hitam solid + glow backlight warna
  petarung + rim light di sisi lampion + ikat kepala, sash, dan kilau
  senjata. Satu jalur render untuk permainan live dan keempat screenshot:
  keterbacaan maksimal di 300px, nol noise detail.
- **Frame impact di setiap pukulan bersih** — speed line + ledakan +
  satu kata onomatopoeia ("BRAK!" / "DUAR!" / "KRAK!" / "PERFECT!") di
  titik impact yang sebenarnya, dibekukan di dalam hitstop. Cover kini
  frame impact sungguhan (pukulan mengenai + lawan terhuyung), bukan
  pose poster — HUD, timer, dan HP sudah berkurang.
- **Satu callout besar dalam satu waktu** — kata impact menggantikan
  float PERFECT!; gema KO di shot win hanya garis + ledakan (banner
  K.O.! yang memegang kata-katanya).
- Empat sistem V2 dipertahankan utuh (Spirit, range & recovery +
  MIN_GAP 48px, perfect block 7-frame, comeback "SEMANGAT MEMBARA").

## The fighters

- **BARA — Si Pandai Bara** (ember brawler): fast short-range jab, a heavy
  uppercut that launches, and the Ember Burst special.
- **TIRTA — Penombak Pasang** (tide spear-fighter): long-reach spear poke,
  a sweeping knockdown, and a Tide Wave projectile special.

## Four systems that lock together

1. **Spirit meter** — builds when you land hits, block, or take damage;
   spend 50 on a special, or save it for the next round (25 carries over).
2. **Range & recovery** — every move has its own reach, startup and
   recovery; whiffed heavies get punished, spacing is a real decision.
   A minimum readable gap is enforced between the fighters (except
   during a strike's wind-up and impact), so the duel always reads as
   two fighters, never one blob.
3. **Block & perfect block** — hold block to take chip damage only; block
   in the first 7 frames of an impact for a perfect block: no damage,
   bonus spirit, and a free counter window.
4. **Comeback meter ("SEMANGAT MEMBARA")** — under 30 HP a fighter
   ignites: +50% damage dealt, but +25% damage taken, and the spirit
   meter drains 5/s while burning. A gamble, not a buff: you hit harder
   while the fuel for specials — and the next round's carry-over —
   burns away. The burning fighter glows ember-red, the meter reads
   MEMBARA!, and embers rise from the body.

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
