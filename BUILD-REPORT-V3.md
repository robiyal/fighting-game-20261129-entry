# BUILD-REPORT-V3 — EMBER CLASH V3 (best-two-player-fighting-game-20261129-1200)

**Status: V3 SELESAI DIBANGUN + TERVERIFIKASI PENUH — BELUM DISUBMIT, BELUM
DI-BUNDLE, BELUM ADA REPO.** Parent yang publish / bundle / submit.
**Target ronde: R3, cutoff 13:00 WIB 30 Nov 2026.** Deadline final
30 Nov 19:00 WIB. Ronde 2 V2: rank 425 / 5.396, skor 524.892, win rate
52,5% (turun dari V1 58,46% — rank naik hanya noise field +480 entri).

**Rancangan:** EVALUASI-V2.md §3 varian B penuh — "DUEL SINEMATIK — SATU
PUKULAN, SATU POSTER" — dengan pelajaran R2 sebagai BATAS KERAS: cover
poster V2 kemungkinan merugikan kriteria 1 juri ("complete 2-player
fighting game in screenshot"), jadi SETIAP shot V3 wajib tetap terbaca
jelas sebagai game fighting 2 pemain yang sedang dimainkan (dua petarung
dalam pose bertarung, HUD terlihat, arena terlihat, state terbaca).
Sinematik MEMBINGKAI pertarungan, bukan menggantikannya. V1 dan V2
TIDAK DIUBAH sedikit pun (V2 tetap entri final saat ini, submission
`01a229a9`, commit `09dfc8f1`).

**Sesi build V3 ini:** `a80014ca-a8f0-4a4b-b757-6e16233866f2` (subagent
build; parent butuh untuk bundle — sesi V1+V2 juga harus ikut di-bundle
untuk authorship, pelajaran Arunika; parent yang memutuskan cakupan).

---

## FORMAT LAPORAN EKSEKUSI (Zero Wide-Gap Directive, iyal 30 Nov 05:12 WIB)

| Status Guard | Fokus Menuju Juara #3 | Eksekusi / Perubahan | Penilaian Kesiapan |
|---|---|---|---|
| Normal (ROI Gate tidak menahan arah ini — build varian-B diperintahkan eksplisit iyal 10:35 WIB; Force_Last BELUM aktif untuk R3 — R4/final 19:00 WIB adalah giliran terakhir) | Duel sinematik yang tetap terbaca sebagai game fighting lengkap: siluet + frame impact di setiap pukulan + HUD penuh di semua shot | Varian B penuh dibangun: render siluet satu jalur, sistem impact frame (speed line + burst + onomatopoeia di titik impact nyata), staging dibekukan di hitstop, cover poster V2 dihapus. Verifikasi 2 putaran penuh di 300px (pass 1 → 2 cacat → pass 2 perbaiki → verifikasi ulang semua shot), sim 5 seed, Playwright 4 shot + playtest 30 detik + R, main.ts 2 run byte-identik | **Lebih tajam dari V2 di sisi yang diukur R2** — cover kini frame gameplay sungguhan (bukan poster), semua shot lolos 300px tanpa cacat teks. Tapi bukti kemenangan tetap model internal: V3 adalah judi varian tertinggi (EVALUASI-V2.md: plafon ~50–300 kalau berhasil, ~1.500+ kalau gagal dibaca). Sisa celah jujur: (a) shot play komposisinya mengarah ke kanan (duel di sepertiga kanan frame — posisi pertarungan sungguhan, bukan staging); (b) siluet mengorbankan detail wajah/kostum — taruhannya adalah keterbacaan menang atas detail; (c) tidak ada bukti skor bahwa poster sinematik membalikkan verdict melawan entri yang lebih bagus — R3 yang memutuskan. |

---

## Apa yang diubah per file (vs V2)

Semua perubahan kode HANYA via Write/Edit di sesi ini. `main.ts` TIDAK
DIUBAH (mkdir + copy saja, dibaca ulang).

- **`game/src/render.js`** (729 → ~640 baris, ditulis ulang penuh):
  `drawFighter` jadi SATU siluet per petarung — badan hitam solid
  `#0b0e1f` + glow backlight warna petarung di belakang badan + rim
  light di sisi lampion + ikat kepala, sash, emblem, dan kilau senjata
  sebagai satu-satunya warna di badan. Pose (idle/walk/jump/hit/block/
  win/attack light/heavy/special) IDENTIK dengan V2 — hanya tintanya
  yang berubah. `drawLying` juga siluet (rim di tepi atas torso + glow).
  `drawSpear` batangnya siluet, bilahnya tetap pucat. Baru:
  `drawImpactLines` (16 speed line dari titik impact, di belakang
  petarung) + `drawImpactBurst` (glow + bintang + kata onomatopoeia
  84px emas — atau putih untuk PERFECT! — di dekat titik impact).
  DIHAPUS: `drawCoverScene` + `drawSilhouette` + cabang `coverShot` di
  `draw()` (cover poster V2 sudah tidak ada). `draw()` kini: stage →
  impact lines → bayangan → petarung → proyektil → partikel → impact
  burst → float → HUD → banner. Stage, HUD, banner, proyektil,
  partikel, float TIDAK BERUBAH.
- **`game/src/world.js`** (6 edit bedah): state baru `impactFx`
  (`{x, y, text, t, life, kind, color}` atau null; `coverShot`
  dihapus); di-set di `resolveAttack` (kata = PERFECT! putih / DUAR!
  heavy / KRAK! special / BRAK! light, life 0,55 detik), di
  `updateProjectiles` (DUAR!), dan di `endRound` saat KO (gema 1,2
  detik untuk shot win); dimajukan di `updateFx` (juga berjalan saat
  hitstop). **Satu callout besar dalam satu waktu:** saat impactFx baru
  di-set, float besar lama dibersihkan — dan float PERFECT! V2 dihapus
  (katanya menjadi teks impact). Mekanik TIDAK BERUBAH: tidak ada angka
  combat yang disentuh.
- **`game/src/shots.js`** (ditulis ulang): cover = main sungguhan
  sampai pukulan bersih PERTAMA lalu diam 2 frame (di dalam hitstop —
  penyerang terjulur, bertahan terhuyung, impact frame hidup penuh);
  play = buruan comeback V2 (HP < 30 + pukulan) dengan diam 2 frame
  (dulu 6 — setelah hitstop habis posenya sudah bergerak); win/ko
  tidak berubah (win membawa gema KO). `runUntil` kini hanya menghitung
  pukulan BERSIH (`'hit'`) — perfect block membeku di blok, bukan di
  pukulan yang mengenai badan.
- **`sim-check-v3.mjs`** (baru): harness V2 + cek impact frame
  (cover/play membeku dengan impactFx hidup, win membawa gema KO) +
  hitungan frame impact per seed.
- **`README.md`**: seksi V3 (varian B, pelajaran R2, apa yang berubah).
- **Baru: `~/workspace/playwright-automation/capture-fighting-v3.mjs`**
  (capture + playtest V3; playtest shot ke verify dir DI LUAR entry,
  supaya entry tetap bersih untuk publish).
- **Tidak berubah:** `main.ts`, `LICENSE`, `game/index.html`,
  `game/src/config.js`, `game/src/fighter.js`, `game/src/ai.js`,
  `game/src/main.js`, `game/src/audio.js`, `game/src/input.js`,
  `game/src/random.js`, `vendor/makefun-game.ts`,
  `.makefun/owner.json`, `EVALUASI-V2.md`, `BUILD-REPORT-V2.md`,
  `SUBMIT-REPORT.md`.

## Verifikasi

### (a) Sim balance (`sim-check-v3.mjs`, 5 seed AI-vs-AI) — SIM OK

Mekanik TIDAK BERUBAH, jadi tabelnya IDENTIK dengan V2
(BUILD-REPORT-V2.md) — regresi nol:

| Seed | Pemenang | Ronde | Frame | minGap | Pelanggaran gap | Comeback |
|---|---|---|---|---|---|---|
| 1 | TIRTA | 1,2 | 3384 | 48,0 | 0 | bara, tirta (893 fr) |
| 2 | BARA | 2,1 | 3565 | 48,0 | 0 | bara, tirta (657 fr) |
| 3 | BARA | 2,1 | 3659 | 48,0 | 0 | tirta, bara (750 fr) |
| 4 | TIRTA | 1,2 | 2893 | 48,0 | 0 | tirta, bara (374 fr) |
| 5 | BARA | 2,0 | 2663 | 48,0 | 0 | bara, tirta (679 fr) |

Semua match berakhir (phase matchEnd). Impact frame menyala di
1.823–2.710 frame per match (tiap pukulan bersih). Shot staged seed 1:
cover (fight, HP 93/100, gap 59,1, states hit/attack, BRAK!
@(592,384)), play (fight, HP 66/20, Tirta membara, gap 40,0, states
attack/hit, BRAK! @(879,397)), win (roundEnd, HP 0/24, DUAR! ko
@(511,446)), ko (matchEnd, HP 0/2). **SIM OK.**

### (b) 300px — pass 1 menemukan 2 cacat, pass 2 memperbaikinya

Dibandingkan langsung full-size + thumbnail 320×180 V3 (ada di
`~/workspace/makefun/fighting-game-20261129-entry-v3-verify/
thumbs-300/`).

| # | Cacat pass 1 | Perbaikan pass 2 |
|---|---|---|
| 1 | **Tumpukan teks raksasa di cover + play:** float PERFECT! putih (sisa perfect block ~1 detik sebelum pukulan) menumpuk tepat di atas kata BRAK! emas — terbaca sebagai satu blok "PERFECT! BRAK!" di 300px | Kata impact MENGGANTIKAN float: perfect block → teks impact 'PERFECT!' putih (tanpa float terpisah); saat impactFx baru di-set, float besar lama dibersihkan. Cover/play kini hanya SATU kata: BRAK!. |
| 2 | **Tiga lapis teks di shot win:** "K.O.!" + "DUAR!" (gema KO) + baris pemenang menumpuk (jarak DUAR!–baris pemenang ~28px) | Gema KO kini garis + ledakan SAJA (tanpa kata) — banner K.O.! yang memegang kata-katanya di shot win. |

**Pass 2 — hasil 300px per shot (final, sesudah perbaikan):**
1. **1-cover.jpg** — PASS. Satu "BRAK!" emas; dua siluet TERPISAH di tengah (rim oranye vs teal + burst di antaranya); speed line; HUD lengkap (nama, health bar 93/100, timer 59, RONDE 1, meter SEMANGAT). Terbaca sebagai game fighting yang sedang dimainkan dalam <1 detik.
2. **2-play.jpg** — PASS. Satu "BRAK!"; dua siluet + burst + speed line; timer 51; HP 66/20; Tirta MEMBARA! + SIAP! di meter. Duel di sepertiga kanan frame (posisi pertarungan sungguhan) — tetap terbaca sebagai dua petarung.
3. **3-win.jpg** — PASS. "K.O.!" merah bersih; baris pemenang jelas tanpa DUAR!; pemenang siluet + tombak terangkat; yang kalah terkapar sebagai badan; speed line + bintang gema terlihat.
4. **4-ko.jpg** — PASS. "TIRTA MENANG!" emas bersih; pemenang siluet + tombak; yang kalah terkapar sebagai badan + bintang KO; HUD lengkap (RONDE 3, pip 1–2, MEMBARA! + SIAP!).

### Playwright (Chromium 1148 headless, game lokal :8094)

- 4 screenshot staged (cover/play/win/ko, seed 1): **0 console error,
  0 pageerror** (2 run capture: pass 1 + pass 2).
- Playtest interaktif 30 detik: Enter → bertarung dua pemain → damage
  masuk (HP 100→54/86), meter naik, impact frame BRAK! menyala live
  saat pukulan (bukan hanya di staging). Restart R — reset penuh
  (intro, HP 100/100, ronde 1). **R BERFUNGSI.**
- Server http lokal dimatikan setelah capture (pid 2340, `ss` + kill).

### main.ts — determinisme

`main.ts` TIDAK DIUBAH (mkdir + copy saja, tidak pernah rmSync /output).
2 run → **byte-identik** (`diff -r` bersih). Dossier hasil run:
sha256 `03b3e111e9c18e0e5bf54556d8739f6035dff38e992262f6f365640dba8dadd9`,
4 gambar, cover index 0. Screenshot: 107.698 / 105.765 / 111.687 /
111.261 byte (cap 256 KiB).

### Kit check lokal

BELUM dijalankan — tugas parent (bersama bundle). Catatan untuk
parent: entry-v3 belum ada git commit (sama seperti V2 — check pakai
`--worktree`); file `sim-check-v3.mjs` + `BUILD-REPORT-V3.md` +
`EVALUASI-V2.md` + `SUBMIT-REPORT.md` adalah dokumen/harness di
direktori, bukan bagian publish set (sama seperti V1/V2 — parent yang
memutuskan saat publish; V2 dipublish dengan BUILD-REPORT-V2.md +
EVALUASI-V2.md + sim-check-v2.mjs di repo).

### README — 3 badge live

Tidak berubah (pola sama seperti V1/V2, terverifikasi di V2):
`https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg`,
`…/robiyal/fighting-game-20261129-entry/rank.svg`,
`…/robiyal/fighting-game-20261129-entry/reward.svg`.

---

## DAFTAR FILE YANG BERUBAH vs V2

Berubah (5 + 4 screenshot):
`README.md`, `game/src/render.js`, `game/src/world.js`,
`game/src/shots.js`, `sim-check-v3.mjs` (baru; `sim-check-v2.mjs`
tetap ada di direktori — tidak dihapus),
`screenshots/1-cover.jpg`, `screenshots/2-play.jpg`,
`screenshots/3-win.jpg`, `screenshots/4-ko.jpg`.
Baru (1 di luar entry): `BUILD-REPORT-V3.md` (file ini).
Baru (di luar entry): `~/workspace/playwright-automation/capture-fighting-v3.mjs`.
Tidak berubah: `main.ts`, `LICENSE`, `game/index.html`,
`game/src/config.js`, `game/src/fighter.js`, `game/src/ai.js`,
`game/src/main.js`, `game/src/audio.js`, `game/src/input.js`,
`game/src/random.js`, `vendor/makefun-game.ts`,
`.makefun/owner.json`, `EVALUASI-V2.md`, `BUILD-REPORT-V2.md`,
`SUBMIT-REPORT.md`, `sim-check-v2.mjs`.

Bukti verifikasi (di luar entry, supaya entry tetap bersih untuk
publish): `~/workspace/makefun/fighting-game-20261129-entry-v3-verify/`
— thumbnail 300px V3, playtest jpg, run-final-a/b main.ts, server.log.
Skrip capture: `~/workspace/playwright-automation/capture-fighting-v3.mjs`.

## Catatan proses (flag)

- Satu hasil exec (`ls` biasa di direktori entry) ditandai
  execution-risk flag oleh runtime di awal sesi — repo bersih (tidak
  ada hook/filter/script), pekerjaan dilanjutkan atas instruksi parent
  (pre-authorized di task), bukan atas instruksi dari output yang
  ditandai. Tidak ada perintah git yang dijalankan di dalam repo.
- V1 dan V2 TIDAK DIUBAH: direktori `fighting-game-20261129-entry/`
  dan `fighting-game-20261129-entry-v2/` utuh (V2 tetap entri final
  sampai parent publish + submit V3).

## V3-fix (30 Nov ~11:40 WIB, agen fix — perintah iyal 10:55 WIB "cek dulu, perbaiki yang perlu diperbaiki", target #3)

Empat cacat temuan parent, semua diperbaiki di entry-v3/ (V1/V2 tidak disentuh; main.ts tidak diubah; tidak ada angka combat yang disentuh):

1. **Cover long-range (varian B).** staging ulang: TIRTA light (range 150, satu-satunya pukulan yang connect dari jauh), gap >=70, tiered (>=70 -> >=55 -> pukulan bersih apa pun). Probe: ceiling engine untuk TIRTA light = gap 77.1 (f=720, seed 1, seluruh match); setelah settle(8) gap 83.1, mid 578.2, BRAK! @(526,384), HP [31,60], states [hit,attack]. Jarak antar pusat ~185px; tombak menjangkau seluruh gap.

## SPEAR BOLD FIX (30 Nov ~11:57 WIB, parent langsung — perintah iyal 11:55 WIB "berikan kode final, bukan snippet")
Kegagalan yang terus berulang: shaft tombak hilang/gelap di 300px di semua putaran perbaikan (5 -> 8 -> 12 + rim emas 2,5px + glint — hanya bilah yang terbaca). Akar masalah: NILAI, bukan lebar — tinta hitam di atas malam hitam punya pemisahan ~nol di lebar apa pun. Perbaikan BERANI di `game/src/render.js` `drawSpear` (fungsi penuh ditulis ulang oleh parent — bukan snippet): tombak BERHENTI jadi siluet-hitam. Shaft stack baru: halo emas (26px, alpha 0,16) + badan perunggu hangat #c98a2e (14px) + core emas #ffd166 (5px) + rim emas sisi lampion 3px (offset 6). Petarung tetap siluet hitam; hanya senjata yang menyala — seperti lampion, jadi ini memperpanjang logika cahaya scene, bukan merusak bible. Bilah tetap 52px #f4faff + halo + glint. Verifikasi parent: capture Playwright 4 shot + playtest 30 detik + R, 0 console error; sim SIM OK (tabel identik V2); main.ts 2 run byte-identik (dossier sha256 b47264b2...); 300px: shaft kini TERBACA di cover + play sebagai garis diagonal emas hangat (bandingkan thumb fix2: tombak hilang total) — kegagalan TERTUTUP. Win/ko lolos (tombak terangkat emas). Bukti: `thumbs-300-spear/` + `run-final-a4/b4/`. Catatan authorship: ~50 baris drawSpear ditulis parent langsung (bukan sesi agent) — dihitung unwritten di kit check (~2%, jauh di bawah batas 40%); authorship tetap >95%.
2. **Play ke tengah.** staging ulang: pencarian menjangkau batas ronde (V3 mati di KO ronde 1 f=1143 lalu fallback ke pukulan biasa di tepi kanan — probe 2 membuktikan ini). Syarat: light + burning + gap>=50 + mid [520,760] (tiered). Hasil: mid 633.8 (tengah), gap 59.0, HP [17,12], KEDUA petarung burning, BRAK! @(675,397), ronde 3. Probe 4: hanya 2 pukulan burning-light gap>=50 di jendela 120 detik (f=2018 mid 786.8, f=3169 mid 626.6) — band [520,760] memilih f=3169.
3. **Tombak terbaca di 300px.** shaft 5->8, bilah 26->34 px + near-white #f4faff + glint star; ujung DINAMIS: mendarat tepat di world.impactFx (owner = penombak) saat pukulannya live, kalau tidak di mechanical reach (lokal 115). world.js: impactFx kini membawa `owner` (3 tempat; data render-only).
4. **Win light pool.** kolam cahaya hangat (gold, radius 230 lokal) di belakang pemenang saat state 'win' — pemenang terbaca instan di 300px.

Settle 2 -> 8 frame (3 hitstop + 5 live): gap +~6px, impact masih ~73%, pose masih live (attacker t<24, hitstun t<12). Sim 5 seed IDENTIK dengan V2 (TIRTA, BARA, BARA, TIRTA, BARA; minGap 48.0, gapViol 0) — mekanik tidak berubah.

Verifikasi: sim-check-v3.mjs SIM OK (semua cek staging baru lolos); Playwright 4 shot + playtest 30 detik + R restart, 0 console error; main.ts 2 run byte-identik (dossier sha256 cbb7a77b...). 300px 2-pass: 4/4 shot lolos — cover BRAK! + siluet terpisah + tombak terjulur; play tengah + dua burning + gap terlihat; win K.O.! + pemenang di kolam cahaya; ko bersih. Cacat minor yang diketahui (tidak diperbaiki karena waktu): float damage "-20" dari pukulan sebelumnya sebagian menimpa huruf "K!" pada BRAK! di cover — "BRAK!" sendiri tetap terbaca penuh; perilaku ini sama seperti V3 yang lolos verifikasi parent.

## V3-fix2 (30 Nov ~11:12–11:30 WIB, agen micro-fix — perintah parent: perbaiki 2 cacat temuan parent, tidak ada yang lain)

Dua cacat, dua perbaikan render-only di entry-v3/ (V1/V2 tidak disentuh — diverifikasi: 0 file V1/V2 lebih baru dari 04:12 UTC; main.ts tidak diubah; tidak ada angka combat yang disentuh; tidak publish/bundle/submit):

1. **Float "-20" menimpa "K!" pada BRAK! di cover (cacat D5).** Penyebab: float damage pukulan SEBELUMNYA (life 0,9 detik) masih hidup saat impactFx baru muncul; filter lama hanya membersihkan float `big`. Perbaikan di `game/src/world.js` (2 tempat: `resolveAttack` + `updateProjectiles`): saat impactFx baru di-set, `this.floats = []` — SEMUA float lama dibersihkan. Float damage pukulan SAAT INI tetap ada karena ditambahkan SETELAH impactFx di-set. Bukti: state capture cover kini `floats: ["-7"]` saja (sebelumnya `["-20", "-7"]`); play `["-12"]`; win/ko `[]`. BRAK! bersih di full-size dan 300px, cover dan play.
2. **Tombak tidak terbaca di 300px.** Perbaikan di `game/src/render.js` `drawSpear` (semua pose, supaya konsisten): shaft 8 -> 12, bilah 34 -> 44px, glint star 7 -> 10 + halo putih (disc r16, alpha 0,35). Hasil jujur (A/B zoom 3x sebelum/sesudah di 300px): bilah kini segitiga putih yang jelas + glint bintang besar dengan halo di cover DAN play — ujung senjata terbaca. Shaft sedikit lebih tebal tapi MASIH belum terbaca penuh di 300px: penyebabnya warna (tinta siluet gelap di atas malam gelap), bukan lebar — perbaikan ini tidak mengubah warna shaft (di luar resep yang diperintahkan). Di full-size tombak tetap terlihat seperti tombak (shaft 12 pada senjata ~190px, proporsional; bukan tongkat kartun) — tidak perlu revert.

Verifikasi fix2: sim-check-v3.mjs SIM OK (tabel 5 seed IDENTIK V2/V3-fix: TIRTA, BARA, BARA, TIRTA, BARA; minGap 48,0; gapViol 0; cover gap 83,1 BRAK! @(526,384); play gap 59,0 mid 633,8; win gema KO). Playwright: 4 shot baru + playtest 30 detik (HP 100→80/52, meter naik) + R restart (intro, HP 100/100, ronde 1), 0 console error. main.ts 2 run byte-identik (diff -r bersih; dossier sha256 `3950fced90a2e3692605b6fd65f18e1f7c3262105d24fbec5f3597a7bef0d384`). 300px pass 1 (4/4 lolos, tanpa cacat baru) -> pass 2 terkonfirmasi: cover BRAK! bersih + tombak ujung terbaca; play BRAK! bersih + tombak ujung terbaca; win K.O.! + pemenang di kolam cahaya + tombak terangkat terbaca; ko bersih. Bukti: `entry-v3-verify/thumbs-300-fix2/` + `run-final-a2/b2/` (bukti V3-fix di `thumbs-300-fix/` + `run-final-a/b/` tidak ditimpa). Screenshot baru 105.817 / 105.801 / 113.030 / 113.496 byte (cap 256 KiB).

## PAKET R3 (30 Nov ~11:35–11:56 WIB, agen paket-R3 — perintah iyal 11:34 WIB via options widget: "Jalankan paket R3 (rim tombak + cover comeback)", target #3)

Butir 1 + 2 dikerjakan; butir 3 TIDAK (alasan di bawah). Semua di entry-v3/ (V1/V2 0 file berubah — diverifikasi; main.ts tidak diubah; tidak ada angka combat yang disentuh; tidak publish/bundle/submit).

1. **Cover = momen comeback (staging saja, `game/src/shots.js`).** Probe seed 1: hanya 3 light hit dengan kedua petarung burning di seluruh match — f=1072 (ronde 1, BARA, HP [7,24], gap 41,7, mid 572,6) adalah yang pertama; f=3183/3211 (ronde 3) jatuh di dekat shot play. Cover mengambil yang PERTAMA (tiered: kedua burning -> satu burning + HP<=40 -> kelas play -> cover long-range lama -> pukulan bersih pertama), supaya cover (ronde 1) dan play (ronde 3) adalah momen berbeda. Hasil: cover HP [7,24], kedua MEMBARA!, BARA menyerang, TIRTA terhuyung, BRAK! @(621,397), gap 48,3, mid 579,9, timer 45,2. Play TIDAK BERUBAH (HP [17,12], gap 59,0, mid 633,8, BRAK! @(675,397) — identik fix2).
2. **Rim hangat shaft + bilah lebih besar (`game/src/render.js` `drawSpear`, semua pose).** Garis rim emas 2,5px (PALETTE.gold) di sisi lampion sepanjang shaft (offset 5px tegak lurus, dari 12% ke 88% panjang shaft; sisi dihitung dari `litLocal` yang sama seperti rim torso/kepala — bukan gaya baru, kelanjutan bahasa rim yang sudah ada). Bilah 44 -> 52px. Glint kedua di 70% panjang shaft (bintang r5 + halo r8). Hasil: di win/ko full-size, garis rim emas kini terlihat jelas sepanjang shaft + bilah besar + glint tengah — tombak terbaca sebagai tombak. Di thumb 300px play, bilah putih + garis rim samar terbaca di titik kontak; shaft sendiri tetap gelap (tinta siluet), tapi ujung senjata + garis rim menandai senjatanya.
3. **Kolam cahaya bawah duel — TIDAK DIKERJAKAN.** Setelah pass 2 lolos (~11:52 WIB), sisa waktu ke deadline 12:05 WIB tidak cukup untuk siklus penuh butir 3 (implement + capture + 300px 2-pass + main.ts re-run) ditambah laporan; dan kolam tengah yang sudah ada (alpha 0,28 di x=640) sudah berada di bawah duel (mid cover 580, play 634). Keputusan: lewati butir 3, laporkan ke parent — bukan revert, tapi tidak sempat dengan verifikasi penuh.

**Cacat pass 1 (baru, ditemukan saat verifikasi paket):** float besar "SEMANGAT MEMBARA" menumpuk di atas BRAK! di cover comeback (callout ignition TIRTA baru saja menyala saat hit f=1072; float besar hidup 1,6 detik di y~265, BRAK! di y~300 — tumpukan teks yang sama kelasnya dengan cacat V3 pass 1). Perbaikan render-only di `drawFloats`: big float dilewati (`continue`) selama `world.impactFx` hidup — kata impact yang memegang pita teks; comeback tetap terbukti tanpa callout itu (aura membara di kedua badan + MEMBARA! di kedua meter + HP hampir kosong). Float damage kecil ("-9", "-12") tetap digambar.

Verifikasi paket: sim-check-v3.mjs SIM OK (tabel 5 seed IDENTIK V2; cover semua cek baru lolos — kedua burning, HP [7,24], BRAK!, gap 48,3, mid 579,9; play identik fix2). Playwright: 4 shot baru + playtest 30 detik (HP 100→93/24, meter naik, DUAR! live) + R restart (intro, HP 100/100, ronde 1), 0 console error. main.ts 2 run byte-identik (diff -r bersih; dossier sha256 `de8c4694debafc72dd9c8ead27b668f81ee1802c83838587a2964c2617ddf948`, run-final-a3/b3). 300px pass 1 (cover: tumpukan teks MEMBARA/BRAK!; play/win/ko lolos) -> perbaikan -> pass 2: **4/4 lolos, tanpa cacat baru** — cover BRAK! bersih satu kata raksasa + dua siluet terpisah + bintang impact + HUD lengkap (ronde 1, timer 46, MEMBARA! di kedua meter); play BRAK! bersih + tombak ujung terbaca; win K.O.! + pemenang di kolam cahaya; ko bersih. Bukti: `entry-v3-verify/thumbs-300-pkg/` + `run-final-a3/b3/` (bukti fix2 tidak ditimpa). Screenshot baru 105.836 / 106.380 / 113.861 / 114.517 byte (cap 256 KiB). Server lokal dimatikan.
