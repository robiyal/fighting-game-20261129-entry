# BUILD-REPORT-V2 — EMBER CLASH V2 (best-two-player-fighting-game-20261129-1200)

**Status: V2 SELESAI DIBANGUN + TERVERIFIKASI PENUH — BELUM DISUBMIT, BELUM
DI-BUNDLE, BELUM ADA REPO.** Parent yang publish / bundle / submit.
**Target ronde: R3, cutoff 13:00 WIB 30 Nov 2026** (R2 07:00 WIB DITAHAN —
V1 tetap berdiri). Deadline final 30 Nov 19:00 WIB. Ronde 1 V1: rank
1.025 / 4.916, skor 584.590, win rate 58,46%.

**Rancangan:** EVALUASI-V2.md §4 — fondasi C (polished core) + cover siluet
B + comeback meter A. Target 3x: margin win rate 8,46 → 25,4 poin
(~75% win rate). V1 TIDAK DIUBAH sedikit pun — masih fallback utuh
(commit `3abe1ade`, submission `01a2275b`).

**Sesi build V2 ini:** `51d34d16-1f4f-481e-a64b-82093622ee7e` (subagent build,
parent butuh untuk bundle). Catatan bundle (pelajaran Arunika): file V2
yang TIDAK berubah vs V1 ditulis di sesi build V1 — bundle sesi V2 ini
saja berisiko authorship rendah untuk baris-baris itu; parent yang
memutuskan cakupan bundle (sesi V1 ada di bundle submit V1:
`~/workspace/makefun/fighting-game-20261129-submit/`).

---

## FORMAT LAPORAN EKSEKUSI (Zero Wide-Gap Directive, iyal 30 Nov 05:12 WIB)

| Target Level | Kelemahan Kritis yang Dihantam | Upaya Maksimal yang Dilakukan | Kesiapan Menuju Puncak |
|---|---|---|---|
| Juara #3 (Zero Wide-Gap Standard) | 4 cacat R1 yang terbukti di 300px: (1) petarung menyatu jadi satu blob, (2) PERFECT! tak terbaca (gelap-di-atas-gelap), (3) teks K.O. bertabrakan dengan bayangannya, (4) badan terkapar terbaca sebagai kotak hijau. Plus: V1 tidak punya momen poster dan tidak punya sistem ke-4. | Sintesis penuh C+B+A: MIN_GAP 48px ditegakkan di engine (bukan staging), PERFECT! jadi tipe raksasa putih 64px + glow emas di band atas, float dibersihkan saat ronde berakhir, badan terkapar digambar ulang sebagai badan, cover diganti poster siluet, sistem comeback ke-4 dengan biaya nyata. Verifikasi 2 putaran penuh (pass 1 → temukan 2 cacat baru di screenshot → pass 2 perbaiki → verifikasi ulang semua shot di 300px + bandingkan langsung dengan thumbnail V1). Sim 5 seed, Playwright 4 shot + playtest + probe R terpisah, main.ts 2 run byte-identik, kit check lokal. | **Mendekati standar #3 di sisi craft — semua cacat terukur HILANG (bukan membaik sedikit), dibuktikan side-by-side 300px vs V1. Tapi bukti kemenangan masih model internal, bukan skor juri:** target 75% win rate adalah proyeksi, bukan pengukuran; R1 58,46% → #3 butuh lompatan besar dan satu ronde polish tidak bisa menjaminnya. Sisa gap jujur: (a) petarung di shot play masih kecil di tengah frame (geometri staging warisan V1 — cover yang memikul poster); (b) baris pemenang kecil di 300px; (c) sinyal visual comeback di still mengandalkan glow + label MEMBARA! (banner ignisinya hanya hidup ~1,4 detik). Dorongan berikutnya adalah hasil R3 itu sendiri — bukan polish buta lagi. |

---

## Apa yang diubah per file (vs V1)

Semua perubahan kode HANYA via Write/Edit. Tiap file penting direvisi ≥2x
(thinking_revised). `diff -rq` V1 vs V2: 8 file berubah + 4 screenshot
berubah + 1 file baru; sisanya identik.

- **`game/src/config.js`** (68 → 86 baris): `MIN_GAP = 48` (jarak minimum
  antar-petarung, hurt-box ke hurt-box); `COMEBACK_HP = 30`,
  `COMEBACK_DMG_OUT = 1.5`, `COMEBACK_DMG_IN = 1.25`,
  `COMEBACK_DRAIN_PER_SEC = 5`.
- **`game/src/fighter.js`** (302 → 328): `isComeback()` (hidup, HP < 30,
  bukan KO); flag `comebackAnnounced` (direset di `reset()`); spirit
  terkuras 5/detik saat membara di `update()`; pengali damage di
  `takeHit()` — penyerang membara ×1.5 (pembulatan ke atas), bertahan
  membara ×1.25, chip damage tidak diskalakan.
- **`game/src/world.js`** (513 → 585): `separateFighters()` ditulis ulang
  (MIN_GAP ditegakkan di luar startup+active strike, sadar dinding, sisa
  dorong dibagi); `updateComeback()` baru (callout besar "SEMANGAT
  MEMBARA" + ledakan emas + partikel ember naik tiap 6 frame saat
  menyala, RNG seeded); counter `frames` + flag `coverShot` (direset di
  `reset()`); float PERFECT! jadi besar-putih; float K.O./TIME!/DRAW
  dihapus dari `endRound` (banner yang membawa); `addFloat` terima opts
  `{big, life}`; float besar naik lebih lambat (18 vs 46 px/detik).
  **Pass 2:** `addFloat` — maksimal SATU float besar hidup (yang baru
  menggantikan yang lama) + float besar dijepit ke band atas (y ≤ 250),
  jauh dari badan petarung; `endRound` mengosongkan `floats` (callout
  sisa pertarungan tidak boleh menghantui banner K.O.).
- **`game/src/render.js`** (550 → 729): cabang `draw()` cover
  (`drawCoverScene` ganti petarung live, float dilewati di mode cover);
  aura api comeback di `drawFighter`; `drawLying` ditulis ulang sebagai
  badan sungguhan (dua kaki tertekuk + telapak, torso meruncing + sash,
  dua lengan terentang, kepala + ikat kepala/rambut, bintang KO);
  `drawFloats` varian besar (64px putih, outline 12px, glow emas,
  x dijepit [340, 940]); `drawHud` terima `now`; `drawMeter` tampilkan
  label merah "MEMBARA!" + border merah berdenyut saat membara; spasi
  banner roundEnd dilebarkan (banner y 280→250, baris pemenang y
  380→400). Baru: `drawCoverScene` + `drawSilhouette` — 18 speed line
  dari (640, 380), ledakan emas + bintang, siluet di x=440 (Bara,
  menghadap kanan) dan x=840 (Tirta, menghadap kiri), nyaris-hitam
  `#0b0e1f` dengan rim warna petarung di sisi tengah, ikat kepala, tinju
  bara menyala, tombak Tirta sejajar titik benturan; banner "BRAK!"
  150px emas di y=232 + "BARA VS TIRTA" 30px di y=330; bayangan tanah di
  bawah posisi siluet.
  **Pass 2:** float besar panjang ("SEMANGAT MEMBARA") turun ke 52px,
  glow mengecil 190→160px.
- **`game/src/shots.js`** (67 → 78): cover set `world.coverShot = true`;
  play berburu hit dengan HP minimum < 30 (COMEBACK_HP) supaya shot
  menampilkan aura api + meter MEMBARA! + health bar rendah, dengan
  fallback ke staging mid-fight biasa kalau ronde berakhir duluan (tidak
  pernah shot roundEnd).
- **`game/src/ai.js`** (89 → 99): helper `reachOf()` (range + 0,2×width +
  foe.width/2 + lunge×startup/60 − 10) untuk trigger light/heavy;
  `want = reachOf(light) × 0,85` (trigger lama `range + 15` tidak akan
  pernah menyala dengan MIN_GAP — AI akan jalan di tempat selamanya).
- **`game/src/main.js`** (97 → 100): event `comeback` dipetakan ke
  `audio.sfx('special')` (sting ignisi).
- **`README.md`** (53 → 72): seksi V2 + sistem ke-4 didokumentasikan;
  3 badge live make.fun sudah ada sejak awal (terverifikasi — lihat
  bawah). **Tidak berubah:** `main.ts` (sudah mkdir + copy saja,
  dibaca ulang), `LICENSE`, `game/index.html`, `audio.js`, `input.js`,
  `random.js`, `vendor/makefun-game.ts`, `.makefun/owner.json`.
- **Baru: `sim-check-v2.mjs`** (85 baris, harness Node, bukan bagian
  game): balance AI-vs-AI 5 seed + cek shot staged (pelanggaran gap di
  luar strike, trigger comeback, fase).

## Sistem ke-4 — comeback meter ("SEMANGAT MEMBARA"): biaya nyata

Saat HP < 30%: petarung menyala — aura api ember, label meter "MEMBARA!",
banner callout besar sekali saat ignisi, damage yang diberikan ×1.5.
**Biayanya (Dua Lapis — tiap keputusan ada biayanya):** (1) damage yang
DITERIMA juga naik ×1.25 — membara = lebih rapuh, satu combo lawan bisa
mengakhiri; (2) spirit meter terkuras 5/detik selama membara — bahan
bakar special DAN carry-over 25 ke ronde berikut ikut terbakar; memakai
comeback untuk membalik ronde berarti mengorbankan ronde berikut.
Bukan buff gratis: judi, bukan hadiah. Terlihat di still sebagai
perubahan keadaan raksasa (glow + label merah + health bar rendah).

---

## Verifikasi

### (a) Fondasi C — 4 cacat V1, diverifikasi HILANG (bukan membaik)

Dibandingkan langsung: thumbnail 320×180 V2 vs V1 (ada di
`~/workspace/makefun/fighting-game-20261129-entry-v2-verify/
thumbs-300/` vs `thumbs-300-v1/`).

| # | Cacat V1 (300px) | V2 (300px) |
|---|---|---|
| 1 | Blob: dua petarung menyatu jadi satu gumpalan oranye-teal di tengah (cover + play) | DUA petarung terpisah di semua shot. MIN_GAP 48 ditegakkan engine; sim 5 seed: minGap persis 48,0, **0 pelanggaran** di luar strike. Di shot play (gap 37,6 — jendela strike yang diizinkan) warna oranye vs teal + tombak + partikel tetap memisahkan keduanya. |
| 2 | PERFECT! tak terbaca: abu-abu kecil, gelap-di-atas-gelap | PERFECT! putih 64px + outline 12px + glow emas di band atas — terbaca instan di 300px (shot 2). |
| 3 | Tabrakan teks: "K.O.!" + bayangan "K.O." + baris pemenang menumpuk | "K.O.!" merah raksasa BERSIH (float K.O. dihapus, float sisa dibersihkan saat ronde berakhir), "TIRTA MEMENANGKAN RONDE" terpisah jelas di bawahnya (shot 3). |
| 4 | Badan terkapar = kotak hijau | Badan sungguhan: torso oranye, kaki tertekuk + telapak, lengan terentang, kepala + ikat kepala + bintang KO (shot 3 & 4). |

**Pass 1 menemukan 2 cacat BARU di screenshot (cek ulang wajib):**
shot play — 3 float besar menumpuk dan MENUTUPI petarung; shot win —
float besar sisa ("SEMANGAT MEMBARA" pudar + "PERFECT!" ganda) menghantui
di belakang banner K.O. ("PERFECT!CT!"). **Pass 2 memperbaikinya**
(cap 1 float besar, jepit y ≤ 250, kosongkan float di endRound, font
panjang 52px) dan **semua shot di-capture ulang + dilihat ulang** —
keduanya hilang (lihat hasil 300px di bawah).

### (b) Satu langkah B — cover siluet

Shot 1 di 300px: "BRAK!" emas raksasa + "BARA VS TIRTA" + dua siluet
TERPISAH (Bara kiri, Tirta kanan) + speed line + ledakan bintang —
terbaca sebagai poster dalam <1 detik. Vs V1 cover (dua figur kecil
menyatu + "PERFECT!" abu-abu tak terbaca): lompatan total. Catatan jujur:
siluet masih relatif kecil di frame — banner yang memikul pembacaan,
bukan ukuran figur; komposisi sengaja full-body clash di tengah, bukan
close-up.

### (c) Satu sistem A — comeback meter

Sim 5 seed: comeback terpicu untuk KEDUA petarung di SEMUA seed
(374–893 frame membara per match). Shot play seed 1: HP [7, 24], kedua
petarung membara, meter [29, 98], label MEMBARA! di kedua meter, aura
oranye terlihat. Playtest interaktif: Tirta membara di HP 6, float
"SEMANGAT MEMBARA(big)" muncul live. Balance tidak degenerat: Bara 3 –
Tirta 2 dari 5 seed (V1: Tirta 3 – Bara 2).

### Hasil 300px per shot (V2 final, sesudah pass 2)

1. **1-cover.jpg** — PASS. Poster instan: BRAK! + dua siluet + speed
   line. Tidak ada teks bertabrakan, tidak ada blob.
2. **2-play.jpg** — PASS. SATU "PERFECT!" putih besar di band atas;
   Bara oranye + Tirta teal terlihat jelas mid-strike; "-9" kecil di
   ujung tombak; kedua meter MEMBARA!, meter Tirta "SIAP!"; health bar
   rendah terbaca. Catatan jujur: petarung masih kecil di tengah frame
   (geometri staging warisan V1).
3. **3-win.jpg** — PASS. "K.O.!" bersih tanpa hantu teks; baris pemenang
   jelas; Tirta berdiri angkat tombak, Bara terkapar sebagai badan.
   Baris pemenang kecil di 300px — K.O.! yang memikul shot ini.
4. **4-ko.jpg** — PASS. "TIRTA MENANG!" emas besar bersih; pemenang
   berdiri + tombak; yang kalah terkapar sebagai badan (kaki, lengan,
   kepala, bintang); label MEMBARA! + SIAP! di meter.

### Playwright (Chromium 1148 headless, game lokal :8093)

- 4 screenshot staged (cover/play/win/ko, seed 1): **0 console error,
  0 pageerror** (2 run capture: pass 1 + pass 2).
- Playtest interaktif 30 detik: Enter → bertarung dua pemain → damage
  masuk (HP 100→86/6), meter naik (100/40), comeback terpicu live
  (Tirta HP 6 membara), K.O. benar di run V1-playtest (HP 0, state ko).
- **Restart R — diverifikasi dengan probe terpisah** (`probe-restart.mjs`,
  menunggu fase fight sungguhan karena game time headless lebih lambat
  dari wall time): damage [93, 82] → tekan R mid-fight → reset penuh
  (intro, HP 100/100, ronde 1, 0–0). **R BERFUNGSI di V2 dan di V1.**
  Anomali "after R" di run capture pertama (R tampak tidak bekerja)
  adalah artefak timing Playwright (tekanan tombol tertelan sesaat
  sesudah screenshot), bukan cacat game — probe membuktikannya di kedua
  versi.
- Game time headless berjalan lebih lambat dari wall time (SwiftShader);
  bukan cacat game — di browser nyata timestep 60fps.

### Sim balance (`sim-check-v2.mjs`, 5 seed AI-vs-AI)

| Seed | Pemenang | Ronde | Frame | minGap | Pelanggaran gap | Comeback |
|---|---|---|---|---|---|---|
| 1 | TIRTA | 1,2 | 3384 | 48,0 | 0 | bara, tirta (893 fr) |
| 2 | BARA | 2,1 | 3565 | 48,0 | 0 | bara, tirta (657 fr) |
| 3 | BARA | 2,1 | 3659 | 48,0 | 0 | tirta, bara (750 fr) |
| 4 | TIRTA | 1,2 | 2893 | 48,0 | 0 | tirta, bara (374 fr) |
| 5 | BARA | 2,0 | 2663 | 48,0 | 0 | bara, tirta (679 fr) |

Semua match berakhir (phase matchEnd). Shot staged seed 1: cover
(phase fight, gap 88,1, coverShot=true), play (HP 7/24, keduanya
membara), win (roundEnd, HP 0/24), ko (matchEnd, HP 0/2). **SIM OK.**

### main.ts — determinisme

`main.ts` TIDAK DIUBAH (mkdir + copy saja, tidak pernah rmSync /output).
2 run → **byte-identik** (`diff -r` bersih). Dossier hasil run:
sha256 `faebb5c1881bc70c8519ecc99793635600746bb51906a7a96844cde861fc18bd`,
teks 97.968 byte, 4 gambar, cover index 0. Screenshot: 117.406 /
102.126 / 105.705 / 111.996 byte (cap 256 KiB).

### Kit check lokal

`node cli/makefun.mjs check --repo <entry-v2> --worktree`
(kit level 63; entry-v2 belum ada git commit):
**4 pass / 1 fail / 15 skip / 5 checked at submission.**
- Pass: competition_open, snapshot (64 file, 3.303.601 byte — sebelum
  `verify/` dipindah keluar), license_osi (MIT), entrypoint (main.ts →
  node22).
- Fail: **transcripts_present** — tidak ada transkrip di-upload.
  **DIHARAPKAN:** bundle adalah tugas parent (bukan build agent).
  Semua check thinking (reproduces/priced/revised/dll.) skip karena
  tidak ada sesi untuk dibaca — parent menjalankan ulang check dengan
  bundle.
- Skip: strategy_note, committed_secret (tanpa --dotenv), 12 check
  thinking/run-record.
- At submission (dicek server saat submit): repo_public, repo_owner
  (`.makefun/owner.json` sudah ada di entry — disalin dari V1),
  repo_created_after_open, commit_in_repo, duplicate_snapshot.
- Catatan keamanan: output kit check mengandung saran unduh kit baru
  (`curl … | tar xz`) — **TIDAK diikuti** (instruksi di dalam output
  tool, bukan dari parent; kit level 63 sama dengan yang dipakai V1
  dan submit V1 berhasil dengannya). Parent yang memutuskan soal kit.

### README — 3 badge live

Terverifikasi ada sejak awal (pola sama seperti V1):
`https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg`,
`…/robiyal/fighting-game-20261129-entry/rank.svg`,
`…/robiyal/fighting-game-20261129-entry/reward.svg` — semua link ke
`https://make.fun/bounty/best-two-player-fighting-game-20261129-1200`
(+ `/leaderboard` untuk rank).

---

## DAFTAR FILE YANG BERUBAH vs V1

Berubah (8 + 4 screenshot):
`README.md`, `game/src/config.js`, `game/src/fighter.js`,
`game/src/world.js`, `game/src/render.js`, `game/src/shots.js`,
`game/src/ai.js`, `game/src/main.js`,
`screenshots/1-cover.jpg`, `screenshots/2-play.jpg`,
`screenshots/3-win.jpg`, `screenshots/4-ko.jpg`.
Baru (1): `sim-check-v2.mjs` (harness dev, bukan bagian game).
Tidak berubah: `main.ts`, `LICENSE`, `game/index.html`,
`game/src/audio.js`, `game/src/input.js`, `game/src/random.js`,
`vendor/makefun-game.ts`, `.makefun/owner.json`, `EVALUASI-V2.md`,
`SUBMIT-REPORT.md` (dua dokumen terakhir adalah dokumen kerja di
direktori, bukan bagian publish set — sama seperti V1).

Bukti verifikasi (di luar entry, supaya entry tetap bersih untuk
publish): `~/workspace/makefun/fighting-game-20261129-entry-v2-verify/`
— thumbnail 300px V2 + V1, playtest jpg, run-final main.ts.
Skrip capture: `~/workspace/playwright-automation/capture-fighting-v2.mjs`,
probe R: `~/workspace/playwright-automation/probe-restart.mjs`.

## ADDENDUM — Format laporan eksekusi 05:21 WIB (penegasan direktif, menggantikan format 05:12 WIB di atas)

| Status Guard | Fokus Menuju Juara #3 | Eksekusi / Perubahan | Penilaian Kesiapan |
|---|---|---|---|
| Normal (ROI Gate tidak menahan arah ini — build disetujui iyal atas dasar kuat; Force_Last BELUM aktif untuk R3 — R4/final 19:00 WIB adalah giliran terakhir) | Duel terbaca dalam 1 detik di 300px + cover poster "BRAK!" + sistem comeback ke-4 | Sintesis C+B+A dibangun, diverifikasi 2 putaran (pass 1 → 2 cacat baru → pass 2 perbaiki → verifikasi ulang), dipublish repo HEAD 209e66d6, dibundle 5 sesi (723.348 B, 8 usage rows), kit check 14 pass / 0 fail (authorship 92,8%) | Mendekati standar #3 di sisi craft — semua cacat terukur hilang (bukan membaik sedikit), dibuktikan side-by-side 300px vs V1. Tapi bukti kemenangan masih model internal, bukan skor juri; sisa celah jujur: petarung shot play masih kecil di tengah frame, baris pemenang kecil di 300px, sinyal comeback di still mengandalkan glow + label. Dorongan berikutnya adalah hasil R3, bukan polish buta. |

## Catatan proses (flag)

- Satu hasil exec pass 1 (perintah `ls` biasa di direktori entry)
  ditandai execution-risk flag oleh runtime — repo bersih (tidak ada
  hook/filter/script), pekerjaan dilanjutkan atas instruksi parent
  (pre-authorized di task), bukan atas instruksi dari output yang
  ditandai.
- V1 TIDAK DIUBAH: direktori `fighting-game-20261129-entry/` utuh
  sebagai fallback + entri yang sudah disubmit.
