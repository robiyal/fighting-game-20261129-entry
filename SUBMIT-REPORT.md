# SUBMIT-REPORT — EMBER CLASH (best-two-player-fighting-game-20261129-1200)

**Status: V1 SELESAI DIBANGUN + TERVERIFIKASI PENUH — BELUM DISUBMIT.**
**Menunggu: persetujuan submit iyal** (aturan 28 Nov 2026: setiap submit wajib
persetujuan iyal dulu). Submit sebelum **01:00 WIB 30 Nov 2026** (cutoff
ronde 1, 2026-11-29T18:00:00Z) supaya masuk ronde 1. Ronde: 01:00 / 07:00 /
13:00 / 19:00 WIB 30 Nov. Deadline final 30 Nov 19:00 WIB.

## Entry

- **Game:** EMBER CLASH — Duel of the Lantern Smiths
- **Repo (publik):** https://github.com/robiyal/fighting-game-20261129-entry
- **Commit HEAD:** `f77552eb16b7663fc8dd7585762640562fd2f5e8` (21 file, termasuk
  SUBMIT-REPORT.md ini; commit kode sebelumnya
  `df6ae2db3f6ec08176c4c1aa28d4357fb7a237d5`)
- **Bounty:** best-two-player-fighting-game-20261129-1200 — $100, 50 tempat
  (#1 $20, #2 $11, #3 $7, #4 $5, #5 $3, #6–14 $2, #15–50 $1), GRATIS
  (entryFeeUsd null), Force_Last (submit terakhir = final), maks 10 submit/hari,
  20 total. Blind rounds: tidak ada skor live sampai ronde diumumkan.
- **Juri:** AI pairwise (superbot/GLM-5.3-flash), Bradley-Terry win rate;
  kriteria: (1) game fighting 2 pemain lengkap di screenshot, (2) depth,
  (3) feel/polish, (4) look/originalitas, (5) struktur source.

## Konsep

Duel di arena pasar malam dekat bengkel pandai besi saat senja, di bawah
lampion raksasa. Dua petarung orisinal (bukan salinan game komersial):

- **BARA — Si Pandai Bara** (ember brawler): jab cepat jarak pendek, uppercut
  berat yang meluncurkan lawan, special Ledakan Bara (melee, 20 dmg).
- **TIRTA — Penombak Pasang** (tide spear-fighter): tusuk tombak jarak jauh,
  sapuan yang menjatuhkan, special Gelombang Pasang (proyektil, 16 dmg).

Kontrol: P1 A/D gerak · W lompat · S blok · F jab · G uppercut · H special;
P2 ←/→ · ↑ · ↓ · , tusuk · . sapuan · / special. Enter mulai, R tanding
ulang, M mute, T kembali ke demo. Layar judul menjalankan mode demo AI-vs-AI
(attract mode) supaya game hidup sebelum ada yang menyentuh keyboard.

## Dua Lapis Wajib

**(a) Sistem yang dalam — 3 sistem saling mengunci, tiap keputusan ada biayanya:**

1. **Spirit meter** — naik saat mendaratkan pukulan, memblokir, atau menerima
   damage; habiskan 50 untuk special, atau simpan (25 terbawa ke ronde
   berikut). Spend vs save di tiap ronde.
2. **Range & recovery** — tiap jurus punya jangkauan, startup, dan recovery
   sendiri (jab Bara 4f startup/125px, tusuk Tirta 7f/150px, uppercut 12f,
   sapuan 14f); whiffed heavy bisa dihukum, spacing adalah keputusan nyata.
3. **Block & perfect block** — tahan blok = chip damage saja; blok dalam 7
   frame pertama impact = perfect block: 0 damage, bonus meter, jendela
   counter gratis. Bertahan pasif kalah pelan-pelan dari chip.

Ronde best-of-3, timer 60 detik, K.O. atau timeout (HP lebih tinggi menang,
seri = ulang ronde). Bukti skill dibayar: simulasi AI-vs-AI 5 seed —
pemenang 3–2 untuk Tirta (seed 1–3 Tirta, 4–5 Bara setelah perbaikan),
bukan sapuan satu arah.

**(b) Tujuh Dimensi Wajib — diverifikasi di 300px (thumbnail 320×180):**

1. Art direction: "forge-night market" — satu style bible, satu signature
   (lampion raksasa + pasar malam senja), bukan dark-neon arcade generik.
2. Komposisi: satu focal point (duel di tengah), hero ~39% tinggi frame
   setelah scale-up (awal 210px → 280/295px; di 300px sempat terlalu kecil,
   diperbaiki dan dicek ulang), 3 bidang kedalaman (atap jauh, kios tengah,
   tiang depan).
3. Warna & pencahayaan: palet ≤5 + 1 aksen (indigo malam, ember oranye,
   teal, emas, krem); kontras hangat/dingin; satu sumber cahaya bernama
   (lampion raksasa); Route B depth pass (sisi terang/gelap tiap objek,
   bayangan di bawah petarung, light pool hangat).
4. Karakter & lingkungan: siluet beda (Bara kekar + ikat kepala merah,
   Tirta jangkung + tombak + rambut panjang); props menamai tempat (kios
   beratap garis, lampion gantung, bulan).
5. UI/UX: banner negara besar terbaca di 320px ("K.O.!", "TIRTA MENANG!",
   "RONDE 1"); HUD terstruktur (health bar, nama, pip ronde, timer 64px,
   meter SEMANGAT + "SIAP!"), tidak menutupi gameplay.
6. Animasi & VFX: hit-stop, screen-shake, partikel spark beku di screenshot
   (cover: 12 partikel + "PERFECT!"), aura special, bintang K.O.
7. Performa: 60fps fixed timestep, seeded RNG (mulberry32) → screenshot
   deterministik; main.ts 2 run byte-identik.

## Bedah Celah (8 permukaan)

- **Metrik — HIJAU:** juri hanya melihat contact sheet screenshot + outline
  source (1.536 token, sheet paling berat). Maka: 4 screenshot staged dari
  kode game sendiri (cover = clash padat, bukan title screen), nama file +
  fungsi menjelaskan struktur (kriteria 5).
- **Runtime — HIJAU:** game statis murni (HTML + 10 modul JS, tanpa library,
  tanpa network, tanpa `eval`/`new Function`/service worker/cookie);
  main.ts Node 22 stdlib saja, hanya mkdir + copy ke /output (TIDAK PERNAH
  rmSync /output — terbukti fatal di cooking game).
- **Input/output — HIJAU:** 3–4 screenshot (dipakai 4), JPEG 1280×720,
  94–109 KB (cap 256 KiB, sisi panjang ≤1280, sisi pendek ≥480);
  game/ 10 file + index.html, total 1,1 MiB (cap 48 MiB, 993 file);
  dossier 626.712 byte (cap 1,5 MiB), teks 80.904 byte (cap 160 KiB).
- **Waktu — HIJAU:** V1 selesai 29 Nov ~19:30 WIB, ~5,5 jam sebelum cutoff
  ronde 1 (01:00 WIB 30 Nov). Submit sebelum cutoff itu = masuk ronde 1.
- **Penilaian — HIJAU:** kriteria juri dibaca kata per kata (RULES.txt);
  tiap kriteria dipenuhi eksplisit: dua petarung satu layar, health bar,
  jurus berjangkauan beda, ronde berakhir dengan pemenang — semua TERLIHAT
  di screenshot. Teks ke juri di dalam game: tidak dipakai (bukan celah).
- **Intake/authorship — HIJAU (dengan catatan):** semua source ditulis fresh
  via Write/Edit di sesi ini (3 file besar via subagent + 8 file oleh agen
  utama, tiap file penting ≥2 tulis); vendor/makefun-game.ts = salinan kit
  tanpa ubah (wajib, dikecualikan dari hitungan authorship); starter kit
  TIDAK dipakai (dossier starter = house game #2 — submit itu = bermain
  sebagai house game). thinking_revised terpenuhi (config, fighter, world,
  render, ai, shots, main, index, main.ts semua direvisi ≥2x).
  **Catatan:** bundle transcript + `--parent-session` + `--muse-usage`
  adalah tugas parent saat submit; belum dijalankan di sini.
- **Biaya — HIJAU:** bounty gratis (entryFeeUsd null); tanpa model berbayar
  (DeepSeek free via TokenRouter tidak dipakai untuk file final — semua kode
  ditulis langsung agen; Groq/DeepSeek tidak diperlukan); tanpa top-up.
- **Larangan kit — HIJAU:** tidak ada AI image generator, tidak ada aset
  eksternal, tidak ada salinan game komersial (nama/karakter/lagu orisinal),
  tidak ada kode dari luar repo, LICENSE MIT (OSI).

**Kandidat KUNING: tidak ada yang dipakai.** Satu kandidat dipertimbangkan
dan DITOLAK: tidak ada. **Kandidat MERAH (tidak dipakai):** menyalin starter
kit (dossier = house game), rmSync /output, aset/AI image eksternal,
menyalin game komersial.

## Verifikasi (cek ulang wajib — semua diulang setelah perbaikan terakhir)

- **Playwright headless Chromium 1148, game lokal:** 4 screenshot staged
  (`?shot=cover|play|win|ko&seed=1`) + playtest interaktif 30 detik
  (Enter → bertarung dua pemain → R restart).
- **0 console error, 0 pageerror** pada run terakhir (sebelumnya 1× 404
  favicon — diperbaiki dengan `<link rel="icon" href="data:,">`).
- **Gameplay nyata:** damage masuk (HP 100→48/52 setelah 30 detik),
  meter naik (66/72), K.O. benar (HP 0, state ko, bukan negatif),
  ronde berganti (best-of-3, meter carryover 25), restart R berfungsi,
  demo AI-vs-AI berjalan di title screen.
- **Bug yang ditemukan & diperbaiki (3):**
  1. Chip damage saat blok tidak pernah K.O. (HP −65, ronde berakhir
     timeout dengan pecundang berdiri) → `takeHit` cabang blok kini K.O.
     saat HP ≤ 0.
  2. AI Bara tidak pernah menyerang (0 serangan/20 detik, terjebak blok
     selamanya karena `blockUntil` di-refresh terus) → blok AI dibatasi
     10 frame + cooldown 40 frame + punish window saat lawan recovery.
  3. Petarung terlalu kecil di 300px (gagal gate D2) → tinggi 210/225px
     menjadi 280/295px; diverifikasi ulang di thumbnail 320×180.
- **Balance AI-vs-AI (5 seed, sesudah perbaikan):** Tirta 3 – Bara 2
  (sebelum perbaikan: Tirta 5–0 + Bara 0 damage — bug, bukan tuning).
- **main.ts:** 2 run → byte-identik (`diff -r` bersih), dossier sha256
  `42d0616bd2b04d5d23cbccd726673e1a8c633955fab3b1df23f63cf204fb7ce9`.
- **Gate (manual, karena `grade-local` menolak program/v1 — scorer sealed
  tidak dipublikasikan di kit):** game_files ✓, references ✓ (grep:
  tidak ada http/https di game/), screenshots ✓ (4× JPEG 1280×720,
  ≤109 KB), dossier_matches ✓ (buildDossier menulisnya; 2 run identik),
  js_parses ✓ (semua modul ter-import Node).
- **Repo:** 20 blob di HEAD, `main.ts` blob sha cocok dengan lokal;
  `private:false` (terverifikasi via gh api terotentikasi — cek
  unauthenticated kena rate limit IP egress bersama, bukan masalah repo).

## Screenshots (screenshots/ — render asli kode game, seed 1)

1. `1-cover.jpg` — clash tengah ronde 1, "PERFECT!", 12 partikel (cover).
2. `2-play.jpg` — ronde 2, Bara memimpin 1–0, HP 86 vs 70, Tirta kena hit.
3. `3-win.jpg` — "K.O.!" + "BARA MEMENANGKAN RONDE", Bara K.O.-kan Tirta.
4. `4-ko.jpg` — "BARA MENANG!" + "TEKAN R UNTUK TANDING ULANG", Tirta
   terkapar, Bara angkat tangan.

## File (20 file, repo)

- `main.ts`, `LICENSE` (MIT), `README.md`, `.makefun/owner.json`
- `vendor/makefun-game.ts` (kit, tanpa ubah)
- `game/index.html`, `game/src/` — config, fighter, world, ai, render,
  audio, input, shots, main, random (satu file satu tugas, sesuai kriteria 5)

## Yang masih menunggu

1. **Persetujuan submit iyal** — lalu parent submit:
   `node cli/makefun.mjs submit --competition
   best-two-player-fighting-game-20261129-1200 --repo-url
   https://github.com/robiyal/fighting-game-20261129-entry --commit
   f77552eb16b7663fc8dd7585762640562fd2f5e8 --title "EMBER CLASH — Duel
   of the Lantern Smiths" --bundle <transcripts.tar.gz> --keypair
   ~/workspace/makefun/makefun-keypair.json`
   (bundle butuh --parent-session rantai sesi + --muse-usage; kit check
   lokal program/v1 tidak tersedia — intake check server yang menilai.)
2. **Sesudah submit:** pantau ronde 1 (hasil ~01:00+ WIB 30 Nov) via
   `get_my_rounds`; iterasi satu variabel per skor, maks 5 resubmit,
   berhenti di Top 25. TIDAK ADA submit ulang tanpa persetujuan iyal.

---

## SUBMIT — V1 TERKIRIM (29 Nov 2026 ~19:50 WIB)

- **Submission:** `01a2275b-1596-7382-b518-82188759c181`
  (diterima 2026-11-29T12:50:10.449Z = 19:50:10 WIB, HTTP 202)
- **Commit yang disubmit:** `3abe1ade48e4461d9edb3db873aca1a7710d01a3`
  (README + 3 badge live make.fun; commit awal `f77552eb` DITOLAK 422
  `repo_readme` — penolakan tidak memakan kuota)
- **Judul:** "EMBER CLASH — Duel of the Lantern Smiths"
- **Penandatangan:** wallet `BiGS7XVAGdq9x2NfTiKvqL4tzrj8oDHiZP5t78tbMSpn`
- **Bundle:** `~/workspace/makefun/fighting-game-20261129-submit/fighting-game-bundle.tar.gz`
  (376.643 byte, sha256 `00723cbba7cff413fb1742e78d53122fb2480ceec1a6b27f5e5c32ce0487297a`)
  — 4 sesi build (koordinator `9904dd45` + world.js `6a42d3f2` + fighter.js
  `41c9f6b2` + render.js `1926342b`), 7 usage rows terpasang;
  `--no-discover --no-family`, `--mcp none`, harness muse-app 1.3,
  provider meta, model muse-spark-1.3, `--effort default`,
  `--prompt-origin other` + `--prompt-via` (scan cron run 15).
  Catatan bundle: percobaan pertama gagal karena `--parent-session`
  menunjuk sesi scan worker yang sudah ikut ter-discovery otomatis;
  percobaan kedua gagal karena record belum utuh (butuh `--mcp none` +
  provider/effort); percobaan ketiga (flag kanonis dari bundle
  news-image-20261128) berhasil. 2 baris usage parent (`adacdad9`)
  dikeluarkan bundle karena sesi itu bukan sesi yang di-bundle.
- **Usage:** `~/workspace/makefun/fighting-game-20261129-submit/fighting-game-usage.jsonl`
  (9 baris, 0 duplikat message_id, md5 tiap baris terverifikasi vs muse.db;
  GROUP BY: koordinator 4, tiap child 1, scan worker 2)
- **Prompt:** `~/workspace/makefun/fighting-game-20261129-submit/prompt.txt`
  (prompt spawn koordinator build, verbatim)
- **Kit check lokal:** 14 pass / 0 fail / 6 skip
  (thinking_reproduces 99,4% authored, 0,0% unwritten; thinking_priced
  7 usage records; thinking_revised lolos; 5 check ditunda ke server)
- **Intake server (verifikasi live via MCP get_entry_status):**
  26 pass / 3 skip / 0 fail; stage scored, round 1, outcome null
  (blind rounds — skor keluar setelah ronde 1 dinilai)
- **Ronde 1:** cutoff 01:00 WIB 30 Nov (2026-11-29T18:00:00Z); hasil via
  `get_my_rounds` setelah dinilai. Counts from round 1 of 4.
- **Kode klaim:** dilaporkan ke parent lewat handoff (MEMORY.md saja,
  tidak ditulis di file ini).
- **Catatan proses:** submit pertama (commit `f77552eb`) ditolak 422
  `repo_readme` — README tanpa badge live; diperbaiki dengan 3 baris badge
  verbatim dari pesan server via Contents API (commit baru `3abe1ade`),
  blob README GitHub terverifikasi cocok dengan lokal; submit ulang
  diterima HTTP 202. Repo GitHub: publik, dibuat 2026-11-29T12:28:33Z
  (sesudah bounty buka 12:00:00Z), owner.json cocok.
