# EVALUASI V2 — EMBER CLASH (fighting game, Ronde 1 → Top 50)

**Tanggal:** 30 Nov 2026 ~05:00 WIB. Perintah iyal: evaluasi untuk ke depannya,
pakai Ronde 1 fighting game sebagai contoh. **Ini evaluasi + rancangan eksperimen —
BELUM ada build.** Build hanya jalan kalau iyal memilih varian.

## 0. Fakta dasar (terverifikasi)

- Ronde 1: **skor 584.590, rank 1.025 / 4.916** (get_my_rounds, judged 01:11 WIB).
  Skor = "Judge win rate" → **win rate 58,46%** melawan field (asumsi: skor = win rate × 1e6,
  konsisten dengan semua bounty pairwise lain: 397k–624k).
- Gap ke Top 50: **975 peringkat**. Posisi sekarang: persentil 79,1%. Target: persentil 99,0%.
- **Board blind total** (get_leaderboard mengembalikan 0 entri, skor hanya after-finalize).
  Skor Top 50 TIDAK diketahui — semua target angka di bawah ini adalah estimasi, bukan fakta.
- Juri: AI pairwise (superbot/GLM-5.3-flash), Bradley-Terry. Yang juri lihat: **contact sheet
  screenshot + outline source (1.536 token)**. Kriteria: (1) game fighting 2 pemain lengkap di
  screenshot, (2) depth, (3) feel/polish, (4) look/originalitas, (5) struktur source.
- Ronde tersisa: R2 cutoff **07:00 WIB** (~2 jam dari evaluasi ini), R3 **13:00**, R4/final **19:00**.
  Resubmit terpakai: **0 dari maks 5**. Force_Last: submit terakhir sebelum deadline = final.
- V1 (SUBMIT-REPORT.md): 3 sistem saling mengunci (Spirit meter, range & recovery, perfect block),
  7 dimensi diverifikasi di 300px, 4 screenshot staged, 0 console error, intake 26/3/0.

## 1. LANGKAH 1 — Target 3x, didefinisikan dengan jujur

**"3x" tidak bisa berarti 3x skor** (58,46% × 3 = 175% — mustahil). Satu-satunya unit yang
bisa naik 3x adalah **margin di atas 50%**:

- Margin sekarang: 58,46 − 50 = **+8,46 poin**.
- Target 3x margin: +8,46 × 3 = **+25,4 poin → win rate ~75,4%**.
- Itu definisi operasional target V2: **menang ~3 dari 4 pertandingan pairwise**, bukan ~3 dari 5.

**Kenapa 3x adalah batas BAWAH, bukan jaminan:**

- Kita kalah 41,5% pertandingan. Untuk Top 50 kita harus kalah ~1–5% pertandingan.
  Itu berarti **memangkas angka kekalahan ~10–40x**, bukan 3x. Target 75% win rate adalah
  perkiraan kasar wilayah Top 50 (di field ~5.000 entri, persentil 99 biasanya 75–85%);
  kalau 75% ternyata hanya cukup untuk rank ~150–300, skor R3 yang akan memberi tahu.
- **Kenapa inkremental (+5–10%) pasti gagal:** tengah distribusi sangat padat (rank ~500–2.000
  berdesakan). Kenaikan win rate +3 poin (58,5% → 61,5%) paling-paling membeli ~200–300 peringkat
  — masih ~700 peringkat dari Top 50. Kenaikan +5 poin pun masih menyisakan ~400+. Satu-satunya
  jalan keluar dari tengah yang padat adalah **lompatan keluar** — verdict yang sekarang kalah
  harus berbalik menang melawan entri yang sekarang LEBIH BAGUS dari kita. Polish kecil tidak
  membalikkan verdict melawan game yang lebih bagus; hanya pembeda kategoris yang membalikkan.

**Kesimpulan Langkah 1:** V2 harus menargetkan win rate ~75% (margin 3x). Apa pun yang tidak
punya jalur masuk akal ke angka itu — tolak.

## 2. LANGKAH 2 — Peta Top 1%: apa yang pasti dimiliki 50 besar

Bukti yang dipakai (board blind — TIDAK ada data live Top 50 untuk bounty ini):
(a) pola juara tiga.js-fps-02 (Emberline/KERF/RIMEFALL, BEDAH-KEKALAHAN-GAME.md);
(b) teks kriteria juri RULES.txt; (c) hasil R1 V1 + inspeksi langsung 4 screenshot V1 oleh parent.

| # | Pembeda Top 50 | Status V1 | Bukti |
|---|---|---|---|
| D1 | **Duel terbaca dalam 1 detik di 300px** — dua petarung TERPISAH, penyerang vs bertahan jelas, impact terlihat | **GAGAL (2 dari 4 shot)** | Cover + play: Bara–Tirta dada-menempel, anggota badan kusut → satu gumpalan oranye-teal. Di 300px bukan duel, melainkan satu bentuk. |
| D2 | **Satu momen raksasa per shot** — banner/impact yang tak perlu dibaca | Lolos 2/4 | K.O.! (shot 3) dan BARA MENANG! (shot 4) kuat. Cover + play tidak punya momen raksasa (PERFECT! kecil). |
| D3 | **Depth yang TERLIHAT** — meter, pip ronde, perbedaan jangkauan (tombak vs tinju) tampak di pose | Setengah | Meter + pip ada. Tapi perbedaan jangkauan HILANG saat dada-menempel; tombak Tirta tersembunyi di kusutan. |
| D4 | **Signature yang diingat juri antar-match** — satu ide visual yang tak dimiliki orang lain | Setengah | Lampion raksasa + pasar malam bagus, tapi lampion ada di POJOK — signature-nya bukan PERTARUNGAN-nya. |
| D5 | **Nol cacat terlihat** — tak ada teks bertabrakan, label tak terbaca, badan kotak | **GAGAL (3 cacat)** | (i) PERFECT! di shot 2 gelap-di-atas-gelap, hampir tak terlihat; (ii) shot 3: "K.O.!" merah menabrak bayangan "K.O." kuning + baris pemenang menempel; (iii) Tirta terkapar = kotak hijau datar, bukan badan. |
| D6 | **Outline source terbaca sebagai engineered** — sistem bernama di nama file/fungsi | Lolos | 10 modul, satu tugas per file; 3 sistem bernama. Kriteria 5 aman. |

**Diagnosis presisi:** arena V1 berkualitas Top 50; **pertarungannya sendiri kelas menengah**.
Kita membangun panggung yang indah dengan duel yang berlumpur. Juri menilai kriteria 1
(game fighting lengkap di screenshot) dari DUEL-nya, bukan dari lampionnya. Itulah kenapa
58,46%: di atas rata-rata (arena + banner + sistem), tapi di tengah yang padat (duel tak terbaca).

**Kekuatan V1 yang dipertahankan apa pun variannya:** arena (bulan, lampion, kios, kontras
hangat/dingin), banner K.O./menang yang besar, 3 sistem saling mengunci, source terstruktur.

## 3. LANGKAH 3 — Tiga varian eksperimental (A/B/C)

### Varian A — Maksimalis: "ARENA HIDUP + 5 SISTEM"
- Isi: kerumunan penonton yang bereaksi, lampion bergoyang/redup tiap pukulan, kios bisa hancur,
  +2 sistem (corner pressure + comeback/rage meter), 6 staged shot, partikel 3x, zoom kamera saat
  impact, hit-stop slow-mo.
- **Bisa menang:** kalau juri membaca "paling hidup = paling bagus"; sistem tambahan memperkuat
  kriteria 2 (depth) di outline source.
- **Bisa kalah:** tidak memperbaiki cacat D1/D5 — malah menambah clutter di focal point; sistem
  baru tak terlihat di still; biaya build terbesar (±3–4 jam) → risiko melewatkan cutoff.
  Perkiraan: rank ~600–900. **Bukan lompatan.**

### Varian B — Out-of-the-Box: "DUEL SINEMATIK — SATU PUKULAN, SATU POSTER"
- Isi: reframing total — game dibangun sebagai rangkaian frame poster, bukan simulasi fighting
  biasa. Petarung mulai JAUH (siluet full-body, jangkauan tombak terlihat), satu frame impact
  raksasa dengan speed-line + banner onomatopoeia ("BRAK!"/"DUAR!"). Gaya: siluet hitam solid +
  rim light warna di depan cahaya lampion (keterbacaan siluet maksimal di 300px, nol noise detail).
  Arena sama, bahasa visual beda total.
- **Bisa menang:** satu-satunya varian yang menyerang D1 + D4 secara langsung — juri langsung
  ingat dan langsung paham; di antara 4.916 game "normal", satu poster sinematik menonjol.
  Satu-satunya varian dengan jalur realistis ke Top 50.
- **Bisa kalah:** kalau juri membaca gaya ini sebagai "bukan game fighting lengkap" (kriteria 1)
  atau sebagai gimmick — varians tertinggi, bisa juga jatuh di bawah V1. Butuh pembuktian
  (staging + pose baru, ±2–3 jam).
- Perkiraan: rank ~50–300 kalau berhasil; ~1.500+ kalau gagal dibaca.

### Varian C — Hyper-Polished Core: "SATU DUEL, TANPA CACAT"
- Isi: PANGKAS — partikel dipotong separuh, kios jadi siluet datar, demo/attract disederhanakan.
  Yang tinggal: dua petarung dengan jarak minimum yang ditegakkan (gap terlihat kecuali 6 frame
  impact), 3 jurus per petarung, satu momen perfect-block, satu banner K.O. Perbaiki SEMUA cacat:
  jarak petarung, kontras PERFECT! (tipe raksasa + outline), tabrakan teks K.O., pose badan terkapar.
  Setiap piksel harus mendapat tempatnya.
- **Bisa menang:** memperbaiki D1 + D5 dengan kepastian — tidak ada lagi alasan juri
  menganggap duel tak terbaca; build tercepat (±1–1,5 jam), risiko terendah.
- **Bisa kalah:** "bersih" adalah standar 1.000 besar — bukan pembeda Top 50. Tanpa signature
  baru, plafonnya di tengah-atas.
  Perkiraan: rank ~400–700. **Keuntungan nyata, tidak cukup.**

## 4. LANGKAH 4 — Evaluasi mandiri + kandidat final

| Varian | Perbaiki D1 (blob)? | Pembeda Top 1%? | Biaya | Risiko | Plafon |
|---|---|---|---|---|---|
| A Maksimalis | Tidak | Tidak (sistem tak terlihat di still) | 3–4 jam | Tinggi (cutoff) | ~600–900 |
| B Sinematik | Ya, total | Ya (signature poster) | 2–3 jam | Tertinggi (bisa gagal dibaca) | ~50–300 / jatuh |
| C Polished Core | Ya, pasti | Tidak | 1–1,5 jam | Terendah | ~400–700 |

**Kandidat final (sintesis): C sebagai fondasi + satu langkah paling berani dari B + satu
sistem termurah dari A.**

**"EMBER CLASH V2 — duel yang terbaca dengan mata tertutup":**
1. **Fondasi C (wajib):** tegakkan jarak minimum antar-petarung; PERFECT! jadi tipe raksasa
   kontras tinggi; perbaiki tabrakan teks K.O.; pose ulang badan terkapar sebagai badan.
2. **Satu langkah B (signature):** staging ulang COVER saja sebagai clash siluet full-body —
   dua siluet terpisah, speed-line, satu banner impact raksasa. Tiga shot lain tetap gaya V1
   (supaya kriteria 1 "game fighting lengkap" tidak dipertaruhkan semuanya di satu gaya).
3. **Satu sistem A (murah + terlihat):** comeback meter — saat HP < 30%, aura + banner
   "SEMANGAT MEMBARA" + damage naik; TERLIHAT di still sebagai perubahan keadaan raksasa,
   bukan angka kecil.

Target: win rate ~75% (margin 3x). Kalau R3 tidak menunjukkan lompatan (mis. masih ~60%),
kesimpulannya final: plafon arsitektur ini di tengah-atas, dan R4 ditahan (Force_Last guard).

## 5. Sequencing per ronde (struktur eksperimen)

- Blind rounds + Force_Last = **A/B berurutan, bukan paralel** — satu varian per ronde.
  R2 (cutoff 07:00, ~2 jam lagi): TERLALU MEpet untuk build penuh + bundle + check + approval.
  Opsi: patch-C cepat saja kalau bisa dibangun + diverifikasi + disetujui sebelum 07:00;
  kalau tidak, **tahan V1 di R2** (tidak ada submit = tidak ada risiko Force_Last).
- R3 (cutoff 13:00): **kirim kandidat final (sintesis)** — jendela build ~6 jam, cukup.
- R4/final (19:00): hanya kalau skor R3 melompat (mis. ≥70%) — kirim refinement; kalau R3
  stagnan (~60%), **tahan** (guard Force_Last: jangan ganti entri valid dengan eksperimen).
- Setiap submit: bundle + kit check ulang, persetujuan iyal dulu (aturan 28 Nov).

## 6. Yang TIDAK dilakukan di evaluasi ini

- Tidak ada kode yang ditulis, tidak ada repo yang diubah, tidak ada submit.
- Tidak ada klaim tentang Top 50 yang tidak bisa diverifikasi (board blind).
- Keputusan build ada di tangan iyal: (a) bangun kandidat final untuk R3, (b) bangun varian B
  saja, (c) bangun varian C saja, (d) tahan dulu.
