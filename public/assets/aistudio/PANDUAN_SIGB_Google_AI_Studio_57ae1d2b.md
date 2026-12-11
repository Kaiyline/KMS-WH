# Panduan Membangun Ulang Prototipe SIGB FloorStudio di Google AI Studio

**Sistem Informasi Gudang Benang (SIGB) — Prototipe KMS Warehouse Benang FloorStudio**
Tugas Besar KMS · Tahap uji sistem, dokumentasi, dan deployment
Adriel Aviosa (2373004) · Juan Christian T (2373029) · Kevin Alfa Setiawan (2373032)

> Panduan ini disusun per Desember 2026. Tampilan Google AI Studio cukup sering berubah. Jika nama tombol berbeda, cari fungsi yang sama di menu terdekat.

---

## Daftar isi

1. [Gambaran singkat](#1-gambaran-singkat)
2. [Persiapan](#2-persiapan)
3. [Langkah 1 — Siapkan repository GitHub](#3-langkah-1--siapkan-repository-github)
4. [Langkah 2 — Impor ke Google AI Studio](#4-langkah-2--impor-ke-google-ai-studio)
5. [Langkah 3 — Prompt utama: porting prototipe](#5-langkah-3--prompt-utama-porting-prototipe)
6. [Langkah 4 — Tambahkan Firebase (data bersama real-time)](#6-langkah-4--tambahkan-firebase-data-bersama-real-time)
7. [Langkah 5 — Periksa hasil per modul](#7-langkah-5--periksa-hasil-per-modul)
8. [Langkah 6 — Uji sistem](#8-langkah-6--uji-sistem)
9. [Langkah 7 — Deployment](#9-langkah-7--deployment)
10. [Langkah 8 — Dokumentasi](#10-langkah-8--dokumentasi)
11. [Troubleshooting](#11-troubleshooting)
12. [Lampiran A — Struktur data.json](#12-lampiran-a--struktur-datajson)
13. [Sumber](#13-sumber)

---

## 1. Gambaran singkat

Prototipe yang ada sekarang adalah artifact Claude bernama **SIGB FloorStudio**. Isinya hanya dua file:

| File | Ukuran | Isi |
| --- | --- | --- |
| `index.html` | 66 KB | Seluruh tampilan dan logika (HTML + CSS + JavaScript, tanpa framework) |
| `data.json` | 316 KB | Saldo awal pendataan stok November 2026: 1.083 baris stok, 712 kode × material, segmentasi K-Means, riwayat ledger Excel lama |

Artifact Claude tidak bisa di-deploy ke hosting sendiri. Karena itu, prototipe dibangun ulang di **Build mode Google AI Studio**, lalu dipublikasikan ke **Cloud Run**.

### Apa yang berubah saat pindah ke AI Studio

| Bagian | Di artifact Claude | Di Google AI Studio |
| --- | --- | --- |
| Kerangka aplikasi | Satu file HTML + JavaScript biasa | React (client) + Node.js (server), dibuat oleh agent AI Studio |
| Data saldo awal | `data.json` di samping `index.html` | `public/data.json`, dimuat saat aplikasi dibuka |
| Data transaksi bersama | `window.claude.use('db')` (database bawaan Claude) | **Cloud Firestore** lewat integrasi Firebase |
| Identitas pengguna | `claude.use('user')` | **Firebase Authentication** (Google Sign-In) |
| Unduh CSV | `claude.use('downloads')` | Unduhan biasa lewat `Blob` di browser |
| Mode tanpa database | `localStorage` | Tetap `localStorage` (sebagai cadangan) |
| Hosting | Tidak bisa | Cloud Run, URL publik `*.ai.studio` atau `*.run.app` |

Semua aturan bisnis **tidak berubah**: modul, peran, aturan R1–R18, parameter ambang, pohon keputusan, dan perhitungan stok.

> ⚠️ **Perlu disesuaikan di laporan.** Laporan Pertemuan 11 (bagian 5) menyebut prototipe berbasis **Laravel dan MySQL**. Versi yang di-deploy dari AI Studio berbasis **React + Node.js + Firestore**. Pilih salah satu cara menuliskannya:
> - "Prototipe di-deploy dengan React + Firestore di Google AI Studio; rancangan implementasi produksi tetap Laravel + MySQL", atau
> - ganti semua penyebutan Laravel/MySQL di laporan sesuai teknologi yang benar-benar dipakai.

---

## 2. Persiapan

| Kebutuhan | Keterangan |
| --- | --- |
| Akun Google **pribadi** (Gmail) | Starter Tier untuk deploy gratis **tidak tersedia** untuk akun Google Workspace, termasuk Workspace for Education. Email kampus kemungkinan besar termasuk Workspace, jadi pakai Gmail pribadi. |
| Akun GitHub | Untuk menyimpan kode dan mengimpornya ke AI Studio |
| Paket sumber `sigb-floorstudio-source.zip` | Berisi `prototype/index.html`, `public/data.json`, dan panduan ini |
| Browser Chrome versi terbaru | Matikan ekstensi privasi/ad-blocker untuk situs `aistudio.google.com` bila terjadi error 403 |
| Dua browser atau satu jendela Incognito | Untuk menguji sinkronisasi real-time antar pengguna |

**Pembagian tugas yang disarankan** (bisa disesuaikan):

| Anggota | Tugas utama |
| --- | --- |
| Adriel | Repository, prompt porting, integrasi Firebase, deployment |
| Juan | Uji sistem (skenario UJ-01 s.d. UJ-30), pencatatan hasil uji |
| Kevin | Dokumentasi: screenshot, tabel hasil uji, pembaruan laporan |

---

## 3. Langkah 1 — Siapkan repository GitHub

AI Studio belum menyediakan unggah file langsung di Build mode. Cara paling aman memasukkan kode dan data yang sudah ada adalah lewat **Import from GitHub**.

1. Buka <https://github.com/new>.
2. Isi:
   - **Repository name**: `sigb-floorstudio`
   - Visibility: **Private** (disarankan) atau Public
   - Centang **Add a README file**
3. Klik **Create repository**.
4. Ekstrak `sigb-floorstudio-source.zip` di komputer.
5. Di halaman repository, klik **Add file → Upload files**, lalu seret **isi** folder hasil ekstrak (bukan foldernya) sehingga strukturnya menjadi:

   ```
   sigb-floorstudio/
   ├── README.md
   ├── docs/
   │   └── PANDUAN_SIGB_Google_AI_Studio.md
   ├── prototype/
   │   └── index.html        ← prototipe asli, dipakai sebagai acuan porting
   └── public/
       └── data.json         ← saldo awal stok Nov 2026
   ```

6. Isi pesan commit `Prototipe SIGB dari artifact Claude`, lalu klik **Commit changes**.
7. Pastikan `public/data.json` berukuran sekitar **316 KB** dan `prototype/index.html` sekitar **66 KB**.

---

## 4. Langkah 2 — Impor ke Google AI Studio

1. Buka <https://aistudio.google.com> dan masuk dengan akun Gmail pribadi.
2. Pilih **Build** di menu kiri.
3. Di kotak prompt, klik ikon **+** (Add files) → **Import from GitHub**.
4. Hubungkan akun GitHub bila diminta, lalu pilih repository `sigb-floorstudio`.
5. Tunggu sampai impor selesai dan file muncul di tab **Code**.

> **Jalur cadangan (jika impor GitHub gagal):** buat aplikasi baru dari prompt di Langkah 3. Setelah aplikasi terbentuk, buka tab **Code**, buat file `public/data.json`, lalu tempel isi `data.json`. Isi `prototype/index.html` bisa ditempel ke file `prototype/index.html` dengan cara yang sama. Jalur ini lebih rawan terpotong karena ukuran file besar, jadi pakai hanya bila impor GitHub tidak berhasil.

---

## 5. Langkah 3 — Prompt utama: porting prototipe

Salin prompt berikut **utuh** ke panel chat Build mode, lalu kirim. Prompt sengaja dibuat sangat rinci supaya agent menyalin perilaku prototipe, bukan mengarang fitur baru.

````text
Repository ini berisi prototipe web "SIGB FloorStudio" (Sistem Informasi Gudang Benang),
prototipe Knowledge Management System untuk warehouse benang karpet hand-tufted.

File acuan:
- prototype/index.html : aplikasi lengkap dalam satu file (HTML + CSS + JavaScript biasa).
- public/data.json     : data saldo awal stok November 2026.

TUGAS: porting prototype/index.html menjadi aplikasi web React + TypeScript di proyek ini
dengan perilaku, teks, dan tampilan yang SAMA. Jangan menambah fitur, jangan mengubah aturan
bisnis, angka ambang, atau teks berbahasa Indonesia. Jangan memakai Gemini API; aplikasi ini
tidak butuh fitur AI.

1. DATA
- Muat public/data.json saat aplikasi dibuka (fetch('/data.json')). Pastikan file ini ikut
  tersaji saat dev maupun setelah build/deploy.
- Struktur: { meta, rows, codes }.
  rows[i] = [no, alamat, rak, posisi, level, material, kode, kode_asli, qty_kg, keterangan, flag, masalah]
  codes[i] = { m, k, sp, q, nl, nb, fl, seg, fk, tk, lk, hk, np_, al, amb, aksi, peran, at, why, sb, h }
  meta = { sumber, log, metrics, segmen, aksi, n_proyek_anon }
- Stok terkini = saldo awal (rows) + transaksi tercatat, persis seperti fungsi recompute():
  MASUK (+), KELUAR (−), RETUR (+ ke alamat tujuan), MUTASI (− asal, + tujuan),
  OPNAME disetujui (+ selisih fisik − sistem). Alamat KARANTINA tidak dihitung sebagai stok.

2. LOGIKA BISNIS — pindahkan TANPA mengubah isi ke file src/lib/rules.ts sebagai fungsi murni:
- rekom(code, qty, params)  → label rekomendasi, peran, kode aturan, alasan
- klasSisa(code, kg, cone, params) → R10 / R11 / R12 / R13 untuk retur sisa
- cekSpk(teks, ...) → R1 / R3 / R6 per baris kebutuhan SPK, buffer dari parameter
- konstanta ROLES, NAV (matriks hak akses), PAR0, SEGC, RULES, TREE, LEAF
- Parameter awal: ambWool 3, ambLain 2, waste 0.5, restock 5, buffer 10, cari 15, lead '2–3 minggu'.

3. TAMPILAN — 10 modul dengan hak akses per peran persis seperti array NAV:
Dasbor, Peta rak, Stok & kartu stok, Transaksi harian, Opname & verifikasi,
Rekomendasi & tugas, Cek kebutuhan SPK, Segmentasi & EDA, Basis pengetahuan, Pengguna & kode.
5 peran: Admin / Kepala Gudang, Petugas Gudang, Finance / Pembelian, Admin Proyek, Owner / Manajemen.
- Pertahankan layar login pemilihan peran, bilah atas nila, navigasi kiri (jadi baris gulir di
  layar < 900px), drawer kartu stok, toast, mode terang/gelap, font IBM Plex Sans/Mono,
  dan semua variabel warna CSS dari prototipe.
- Peta rak: 16 rak × Kiri/Kanan × level 1–10, rak 15 ditampilkan "tidak tercatat",
  format alamat R{rak}-{KI/KA}-L{level}, sel diwarnai sesuai kg, titik merah untuk baris berflag.
- Format angka id-ID (contoh 4.402,89).

4. PENGGANTI API KHUSUS CLAUDE
Prototipe memakai window.claude.use('db' | 'user' | 'downloads'). API ini TIDAK ADA di sini.
- Untuk sekarang simpan data (trx, tugas, kodeBaru, parameter) di localStorage
  dengan kunci 'sigb-local', persis seperti fungsi localSave() di prototipe.
- Unduh CSV: buat file lewat Blob + <a download>, jangan salin ke clipboard.
- Buat lapisan penyimpanan src/lib/store.ts dengan fungsi saveDoc(koleksi, id, data) dan
  subscribe(...) supaya nanti mudah diganti ke Firestore tanpa mengubah komponen.

5. PERUBAHAN TEKS
- Subjudul di bilah atas ganti menjadi:
  "Prototipe KMS · React + Firestore · data awal stok Nov 2026".
- Di modul Basis pengetahuan, hapus kalimat
  "Penomoran R14 untuk pemicu restock perlu dicocokkan dengan tabel R1–R15 asli."

6. KRITERIA SELESAI (cek sendiri setelah build)
- Dasbor (peran Petugas Gudang, belum ada transaksi) berjudul:
  "4.402,89 kg benang di 263 alamat rak — 6 warna rutin perlu dibeli".
- KPI "Perlu verifikasi" = 110 baris data awal.
- Stok & kartu stok menampilkan 712 kode; kartu Acrylic G-22 menunjukkan 11,8 kg di 6 alamat
  dengan rekomendasi "Jaga stok minimum, taruh di level mudah dijangkau" (aturan R14).
- Tidak ada error di console.
````

Setelah agent selesai:

1. Lihat **preview** di panel kanan. Layar login pemilihan peran harus muncul.
2. Masuk sebagai **Petugas Gudang**, lalu cocokkan judul Dasbor dengan kriteria nomor 6.
3. Jika ada yang belum sesuai, lanjutkan dengan prompt perbaikan di [Langkah 5](#7-langkah-5--periksa-hasil-per-modul). Jangan ulangi prompt utama dari awal.
4. Setelah semua sesuai, **commit/sync ke GitHub** (Settings → GitHub) sebagai titik aman sebelum menambah Firebase.

---

## 6. Langkah 4 — Tambahkan Firebase (data bersama real-time)

Tanpa Firebase, setiap browser menyimpan transaksinya sendiri. Untuk uji multi-peran dan demo, data harus tersimpan bersama.

### 4a. Aktifkan integrasi

1. Di Build mode, buka **Settings → Integrations**, lalu klik tile **Firebase Firestore & Auth**.
   Cara lain: kirim prompt `Add Firestore to this app` dan ikuti kartu yang muncul.
2. Pilih lokasi database. Untuk Indonesia, pilih region Asia terdekat yang tersedia, misalnya `asia-southeast2 (Jakarta)`.
3. Setujui Firebase Terms.
4. Agent akan membuat proyek Firebase (atau memakai proyek yang Anda pilih), database Firestore, Google Sign-In, dan file seperti `src/lib/firebase.ts` serta `firestore.rules`.

### 4b. Prompt penyambungan

Setelah integrasi aktif, kirim prompt berikut:

````text
Firebase sudah aktif. Ganti penyimpanan localStorage di src/lib/store.ts dengan Cloud Firestore,
dengan tetap memakai localStorage hanya sebagai cadangan bila Firestore tidak terjangkau.

Koleksi (sama dengan prototipe):
- trx/{id}        : transaksi MASUK, KELUAR, RETUR, MUTASI, OPNAME (field persis seperti di submitTrx dan ajukanOpname)
- tugas/{id}      : tugas rekomendasi yang ditandai selesai {key, t, by}
- kode/{id}       : kode benang baru {m, k, ket, t, by}
- config/param    : parameter aturan {ambWool, ambLain, waste, restock, buffer}
- users/{uid}     : {nama, role, email, t}

Perilaku:
- Pakai onSnapshot untuk trx, tugas, kode, dan config/param supaya perubahan dari satu pengguna
  langsung terlihat di pengguna lain. Indikator di bilah atas: titik hijau
  "Tersimpan bersama, real-time" bila tersambung, titik kuning "Mode lokal (tanpa sinkron)" bila tidak.
- Login: Google Sign-In wajib. Setelah masuk, pengguna mengisi nama dan memilih peran
  (layar pemilihan peran yang sama), lalu disimpan ke users/{uid}. Tombol "Ganti peran" tetap ada
  untuk keperluan uji sistem.
- Setiap transaksi menyimpan uid pengguna yang mencatatnya.
- Data saldo awal TETAP dari public/data.json, jangan disalin ke Firestore.

Security rules (firestore.rules):
- Baca semua koleksi: hanya pengguna yang sudah login.
- trx: create bila login dan request.resource.data.uid == request.auth.uid;
  update hanya untuk mengubah status OPNAME menjadi 'disetujui'/'ditolak' oleh pengguna
  dengan users/{uid}.role == 'admin'; delete tidak boleh.
- tugas, kode: create bila login; update/delete tidak boleh.
- config/param: write hanya role 'admin'.
- users/{uid}: pengguna hanya boleh menulis dokumennya sendiri.
Tampilkan isi firestore.rules setelah selesai.
````

### 4c. Periksa

1. Buka preview, masuk dengan Google, pilih peran **Petugas Gudang**, lalu catat satu transaksi uji.
2. Buka Firebase Console → proyek yang dibuat → **Build → Firestore Database**. Pastikan dokumen baru ada di koleksi `trx`.
3. Baca `firestore.rules` di tab Code, pastikan isinya sesuai prompt.
4. Sync ke GitHub.

> **Catatan keamanan untuk laporan.** Pada mode uji, pengguna bisa memilih perannya sendiri, termasuk Admin. Ini sengaja dibuat supaya penguji bisa mencoba semua peran. Untuk pemakaian nyata, peran harus diberikan oleh Admin (misalnya lewat Firebase Console), bukan dipilih sendiri. Tulis keterbatasan ini di laporan.

---

## 7. Langkah 5 — Periksa hasil per modul

Buka setiap modul dan cocokkan dengan prototipe artifact (bisa dibuka berdampingan). Jika ada yang berbeda, kirim prompt perbaikan **satu masalah per prompt**, sebutkan modul, kondisi sekarang, dan kondisi yang diharapkan.

| Modul | Yang dicek | Contoh prompt perbaikan |
| --- | --- | --- |
| Dasbor | Judul angka, 5 KPI, antrean tindakan per peran, segmen, stok per material, transaksi terakhir | `Di Dasbor, KPI "Alamat rak terisi" menampilkan 0. Seharusnya 263, dihitung dari alamat yang stoknya > 0 seperti fungsi dasbor() di prototype/index.html.` |
| Peta rak | 16 rak, rak 15 "tidak tercatat", warna sel, titik merah, panel alamat dengan tombol Kartu stok/Keluar/Masuk/Pindah/Opname | `Klik sel di Peta rak belum membuka panel kanan. Samakan dengan lokPanel() di prototipe.` |
| Stok & kartu stok | Filter (cari, material, segmen, kondisi, label), 60 baris per halaman, unduh CSV, drawer kartu stok + riwayat ledger | `Kartu stok belum menampilkan riwayat ledger Excel lama (codes[i].h). Tambahkan tabel seperti openKartu().` |
| Transaksi harian | 4 tab (Keluar, Masuk, Retur sisa, Pindah), validasi, kotak aturan retur R10–R13, log harian + CSV | `Saat Retur sisa, kotak penjelasan aturan belum muncul setelah berat diisi. Panggil klasSisa() dan tampilkan seperti di prototipe.` |
| Opname & verifikasi | 110 baris cek fisik, ajukan → menunggu, Admin setujui/tolak | — |
| Rekomendasi & tugas | Tombol per label, tabel alasan, saran beli, tandai selesai, CSV | — |
| Cek kebutuhan SPK | Input multi-baris, hasil R1/R3/R6 | — |
| Segmentasi & EDA | Tabel pembersihan data, sebaran stok, metrik K-Means, profil segmen | — |
| Basis pengetahuan | Asisten pohon keputusan, SOP 6 langkah, parameter (hanya Admin bisa ubah), tabel R1–R18, panduan warna mirip | — |
| Pengguna & kode | Matriks hak akses, daftar kode baru dengan validasi | — |

> **Cek konsistensi penomoran aturan.** Di laporan Pertemuan 11 dan prototipe: R10 = sisa ≥ ambang kembali ke stok aktif, R11 = karantina, R12 = box sisa, R13 = sisa < 0,5 kg. Di laporan Tacit Knowledge (Bab 3), R10 = karantina dan R11 = sisa aktif. Pilih satu penomoran dan samakan di semua laporan.

---

## 8. Langkah 6 — Uji sistem

Metode: **black-box testing** per modul dan per aturan KMS, ditambah beberapa uji non-fungsional. Jalankan di **preview** dulu, lalu ulangi uji kunci (UJ-01, UJ-10, UJ-24, UJ-27 s.d. UJ-30) di **URL hasil deploy**.

**Sebelum mulai:** semua angka harapan di bawah memakai data awal **tanpa transaksi**, lalu dijalankan **berurutan** dari UJ-01. Hanya UJ-10, UJ-18, UJ-21, UJ-22, UJ-25, UJ-28, dan UJ-30 yang menyimpan data; skenario lain cukup diamati tanpa disimpan agar angka di skenario berikutnya tetap cocok. Setelah uji selesai, kosongkan koleksi `trx`, `tugas`, dan `kode` lewat Firebase Console sebelum demo.

### 8.1 Skenario uji fungsional

| ID | Modul / aturan | Peran | Langkah dan data uji | Hasil yang diharapkan |
| --- | --- | --- | --- | --- |
| UJ-01 | Muat data | Petugas Gudang | Buka aplikasi, masuk | Judul Dasbor: "4.402,89 kg benang di 263 alamat rak — 6 warna rutin perlu dibeli" |
| UJ-02 | Dasbor | Petugas Gudang | Lihat KPI | Stok 4.402,89 kg · 693 kode berstok dari 712 · Perlu verifikasi 110 |
| UJ-03 | Hak akses | Finance | Lihat menu kiri | Tidak ada menu Transaksi harian, Opname, dan Pengguna & kode |
| UJ-04 | Hak akses | Admin Proyek | Lihat menu kiri | Ada Cek kebutuhan SPK; tidak ada Transaksi harian dan Segmentasi |
| UJ-05 | Peta rak | Semua | Buka Peta rak | 16 rak tampil; rak 15 bertulisan "tidak tercatat"; sel berwarna sesuai kg |
| UJ-06 | Peta rak | Petugas Gudang | Klik sel `R1-KI-L1` | Panel kanan berisi 4 kode Wool: B-22 5,7 kg · N-266 2,9 kg · G-21 1,5 kg · T-11 1,5 kg, masing-masing dengan tombol Kartu stok/Keluar/Masuk/Pindah/Opname |
| UJ-07 | Kartu stok, R14 | Semua | Cari `G-22`, buka Acrylic G-22 | 11,8 kg di 6 alamat; rekomendasi "Jaga stok minimum…" aturan R14; kotak kuning "Tersebar di 6 alamat" |
| UJ-08 | Rekomendasi R14 | Finance | Rekomendasi & tugas → "Buat usulan pembelian" | 6 kode, termasuk Bamboo N-1107 4 kg |
| UJ-09 | Validasi Keluar | Petugas Gudang | Keluar Wool `N-266` dari `R1-KI-L1`, 1 kg, No. SPK kosong | Ditolak: "Nomor bukti wajib diisi." |
| UJ-10 | Keluar | Petugas Gudang | Keluar Wool `N-266` dari `R1-KI-L1`, 1 kg, SPK `001/SPK/XII/2026` | Tersimpan; stok N-266 menjadi 1,9 kg; muncul di log harian |
| UJ-11 | Stok tidak boleh minus | Petugas Gudang | Keluar Wool `N-266` dari `R1-KI-L1`, 5 kg | Ditolak: "Stok di R1-KI-L1 hanya … kg — tidak boleh minus" |
| UJ-12 | R1 kode tidak terdaftar | Petugas Gudang | Ketik kode `Wool|ZZ-999` | Peringatan "Kode belum terdaftar (R1)" |
| UJ-13 | Retur R12 | Petugas Gudang | Retur sisa Wool `N-266`, 1,8 kg, cone terbaca (**cek kotak aturan saja, jangan disimpan**) | Kotak kuning "R12 · Box sisa berlabel" |
| UJ-14 | Retur R10 (wool) | Petugas Gudang | Retur sisa Wool `N-266`, 3,2 kg (**jangan disimpan**) | "R10 · Kembali ke stok aktif" (≥ 3 kg) |
| UJ-15 | Retur R10 (non-wool) | Petugas Gudang | Retur sisa Acrylic `G-22`, 2,0 kg (**jangan disimpan**) | "R10 · Kembali ke stok aktif" (≥ 2 kg) |
| UJ-16 | Retur R12 batas | Petugas Gudang | Retur sisa Acrylic `G-22`, 1,99 kg (**jangan disimpan**) | "R12 · Box sisa berlabel" |
| UJ-17 | Retur R13 | Petugas Gudang | Retur sisa Wool `N-266`, 0,4 kg (**jangan disimpan**) | "R13 · Sampel / waste" |
| UJ-18 | Retur R11 | Petugas Gudang | Retur sisa Wool `N-266`, 1,5 kg, cone "Tidak / label hilang", **simpan** | "R11 · Karantina"; setelah disimpan stok N-266 tetap 1,9 kg (karantina tidak dihitung stok) |
| UJ-19 | Metode estimasi | Petugas Gudang | Simpan transaksi dengan metode "Estimasi" | Log menampilkan keterangan "berat estimasi, timbang ulang" |
| UJ-20 | Pindah | Petugas Gudang | Pindah alamat dengan asal = tujuan | Ditolak: "Alamat asal dan tujuan sama." |
| UJ-21 | Opname diajukan | Petugas Gudang | Opname: baris No 34 (Wool N-639, `R1-KA-L7`, qty 0), isi berat fisik 0,5, klik Ajukan | Toast "menunggu persetujuan Admin"; stok N-639 tetap 2,0 kg |
| UJ-22 | Opname disetujui | Admin | Opname → Menunggu persetujuan → Setujui pengajuan UJ-21 | Stok N-639 menjadi 2,5 kg (+0,5 di `R1-KA-L7`); baris No 34 hilang dari daftar cek; KPI Perlu verifikasi menjadi 109 |
| UJ-23 | Cek SPK R3/R6/R1 | Admin Proyek | Isi empat baris: `Acrylic G-22 5` · `Wool N-266 4` · `Bamboo N-1107 4` · `Wool ZZ-999 2` | G-22 → R3 Ambil (butuh 5,5 kg, tersedia 11,8 kg); N-266 → R6 Kurang (butuh 4,4 kg, tersedia 1,9 kg setelah UJ-10); N-1107 → R6 Kurang (butuh 4,4 kg, tersedia 4,0 kg); ZZ-999 → R1 Kode baru |
| UJ-24 | Parameter (hanya Admin) | Petugas Gudang | Basis pengetahuan → Parameter | Isian terkunci; tombol Simpan tidak ada |
| UJ-25 | Parameter berubah | Admin | Ubah pemicu restock 5 → 6, Simpan | KPI "Usulan pembelian" berubah dari 6 menjadi 9 kode; kembalikan ke 5 setelah uji |
| UJ-26 | Pohon keputusan | Semua | Jawab: Ya, Ya, Tidak, Ya | "AMBIL DARI BOX SISA (R6)" beserta jejak jawaban |
| UJ-27 | Kode baru | Admin | Daftarkan Acrylic `G-22` | Ditolak: "Kode sudah ada di master." |
| UJ-28 | Kode baru | Admin | Daftarkan Wool `FS-512-C3`, lalu cari di Stok | Kode muncul dengan stok 0 |
| UJ-29 | Unduh CSV | Petugas Gudang | Stok → Unduh CSV | File `stok_benang_YYYY-MM-DD.csv` terunduh dan bisa dibuka di Excel |
| UJ-30 | Real-time | Petugas + Admin | Browser A (Petugas) catat Keluar; browser B (Admin) membuka Dasbor | Transaksi muncul di B tanpa refresh; indikator hijau "Tersimpan bersama, real-time" |

### 8.2 Uji non-fungsional

| ID | Aspek | Cara uji | Kriteria lulus |
| --- | --- | --- | --- |
| NF-01 | Waktu muat | Buka URL deploy di jaringan biasa, catat waktu sampai Dasbor tampil | ≤ 5 detik |
| NF-02 | Tampilan ponsel | Buka di ponsel atau DevTools lebar 390 px | Menu berubah jadi baris gulir; tabel bisa digeser; tidak ada teks terpotong |
| NF-03 | Mode gelap | Ubah tema sistem ke gelap | Semua teks tetap terbaca |
| NF-04 | Keamanan data | Buka URL deploy di jendela Incognito tanpa login | Data transaksi tidak bisa dibaca sebelum login |
| NF-05 | Ketahanan | Matikan internet sebentar, lalu catat transaksi | Muncul pesan gagal atau indikator kuning; aplikasi tidak macet |

### 8.3 Format pencatatan hasil uji

Salin tabel ini ke laporan atau spreadsheet dan isi saat menguji:

| ID | Tanggal | Penguji | Lingkungan (Preview/Deploy) | Hasil aktual | Status (Lulus/Gagal) | Bukti (nama file screenshot) | Catatan / perbaikan |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UJ-01 | | | | | | | |

Untuk skenario yang **gagal**: kirim prompt perbaikan ke AI Studio, uji ulang, lalu catat keduanya (gagal → perbaikan → lulus). Catatan seperti ini menunjukkan proses pengujian yang nyata di laporan.

---

## 9. Langkah 7 — Deployment

### 9.1 Starter Tier (gratis, tanpa billing)

Cocok untuk tugas kuliah. Batasnya **2 aplikasi** dan satu region Cloud Run.

1. Di Build mode, klik **Publish** di kanan atas.
2. Klik **Get Started**.
3. Di **Custom URL**, isi subdomain, misalnya `sigb-floorstudio`. Hasilnya `https://sigb-floorstudio.ai.studio`. Nama subdomain berlaku untuk semua pengguna AI Studio; jika sudah dipakai orang lain, pilih nama lain.
4. Klik **Publish App**.
5. Tunggu sampai proses selesai, lalu salin URL yang diberikan.

### 9.2 Standard deployment (bila Starter Tier tidak tersedia)

Starter Tier tidak tersedia jika akun Anda akun Google Workspace (termasuk akun kampus), pernah punya billing Google Cloud berbayar, atau dinilai belum memenuhi syarat oleh Google. Dalam kasus itu:

1. Buat atau pilih proyek Google Cloud dan aktifkan billing.
2. Hubungkan proyek tersebut ke AI Studio.
3. Klik **Publish**, pilih proyek, lalu publikasikan.

> Penggunaan kecil untuk tugas kuliah biasanya masih dalam kuota gratis Cloud Run, tetapi pantau tagihan di Google Cloud Console.

### 9.3 Setelah deploy

1. Buka URL deploy di jendela Incognito, lalu coba login Google.
2. Jika muncul error `auth/unauthorized-domain`: buka Firebase Console → **Authentication → Settings → Authorized domains** → **Add domain**, lalu masukkan domain deploy (misalnya `sigb-floorstudio.ai.studio` atau domain `*.run.app` yang diberikan).
3. Jalankan ulang UJ-01, UJ-10, UJ-24, UJ-27 s.d. UJ-30 di URL deploy.
4. Sync ke GitHub dan buat tag rilis, misalnya `v1.0-uji-sistem`.
5. **Download ZIP** dari AI Studio sebagai arsip kode final untuk lampiran laporan.

### 9.4 Hal yang perlu diingat

- Firestore yang dibuat agent AI Studio memakai **kuota bersama**. Untuk demo dan pengujian biasanya cukup. Jika kuota habis, upgrade database lewat Firebase Console.
- Menghapus aplikasi di AI Studio **tidak** otomatis menghapus proyek Firebase dan datanya. Hapus manual jika sudah tidak dipakai.
- Jika aplikasi di-unpublish atau dihapus, custom URL dilepas dan bisa diambil orang lain.
- Aplikasi yang dibagikan bisa dilihat dan di-fork kodenya oleh penerima share. Bagikan URL deploy, bukan proyek AI Studio-nya, ke dosen atau pengguna.

---

## 10. Langkah 8 — Dokumentasi

Kumpulkan bukti berikut untuk laporan tahap uji sistem, dokumentasi, dan deployment.

### 10.1 Daftar bukti

| No | Bukti | Isi |
| --- | --- | --- |
| 1 | URL aplikasi | URL deploy aktif + tanggal deploy |
| 2 | Repository | Link GitHub + hash commit/tag rilis |
| 3 | Screenshot per modul | 10 modul, masing-masing dari peran yang relevan |
| 4 | Screenshot uji | Satu screenshot per skenario UJ/NF, diberi nama `UJ-01.png`, `UJ-02.png`, dst. |
| 5 | Tabel hasil uji | Tabel 8.3 yang sudah terisi |
| 6 | Bukti real-time | Dua jendela berdampingan (UJ-30) |
| 7 | Bukti database | Screenshot Firebase Console berisi koleksi `trx` dan `config/param` |
| 8 | Security rules | Isi `firestore.rules` |
| 9 | Arsitektur deploy | Diagram: Browser → Cloud Run (React + Node) → Firestore; `data.json` sebagai saldo awal |
| 10 | Panduan pengguna singkat | Langkah login, pilih peran, mencatat transaksi, opname, cek SPK |

### 10.2 Usulan kerangka bab laporan

1. **Lingkungan implementasi.** Google AI Studio Build mode, React + Node.js, Cloud Firestore, Firebase Authentication, Cloud Run.
2. **Perubahan dari prototipe artifact.** Gunakan tabel di bagian 1 panduan ini.
3. **Rencana dan hasil uji sistem.** Tabel 8.1, 8.2, dan 8.3, ditambah rekap jumlah lulus/gagal.
4. **Deployment.** Langkah, URL, tingkat (Starter/Standard), keterbatasan.
5. **Keterbatasan dan rencana lanjutan.**
   - Peran dipilih sendiri (mode uji).
   - Saldo awal statis dari `data.json`.
   - Kuota Firestore bersama.
   - Rancangan produksi Laravel + MySQL, bila tetap dipertahankan.
6. **Transfer pengetahuan.** Cara orang gudang senior mendampingi pengguna baru memakai sistem (SOP, peta rak, kartu stok, panduan warna).

---

## 11. Troubleshooting

| Masalah | Penyebab umum | Solusi |
| --- | --- | --- |
| Dasbor kosong / "Data gagal dimuat" | `data.json` tidak tersaji | Prompt: `fetch('/data.json') gagal. Pastikan public/data.json tersaji di dev dan setelah deploy.` |
| Angka berbeda dari UJ-01 | Logika `recompute()` atau `rekom()` berubah saat porting | Prompt: `Samakan src/lib/rules.ts baris per baris dengan fungsi rekom() dan recompute() di prototype/index.html.` |
| Agent menambahkan fitur Gemini / chatbot | Kebiasaan default AI Studio | Prompt: `Hapus semua pemakaian Gemini API. Aplikasi ini tidak butuh fitur AI.` |
| Error 403 "Access Restricted" | Ekstensi privasi di browser, atau build bermasalah | Matikan ekstensi, coba Incognito, lalu build ulang |
| Login Google gagal setelah deploy | Domain deploy belum diizinkan | Tambahkan domain di Firebase → Authentication → Authorized domains |
| `Missing or insufficient permissions` | Security rules terlalu ketat atau pengguna belum login | Periksa `firestore.rules`; pastikan sudah login dan dokumen `users/{uid}` ada |
| Tidak muncul opsi Starter Tier | Akun Workspace/kampus atau pernah punya billing | Pakai Gmail pribadi, atau gunakan standard deployment |
| Custom URL ditolak | Subdomain sudah dipakai | Pilih nama lain, misalnya `sigb-fs-2373004` |
| Agent mengubah terlalu banyak sekaligus | Prompt terlalu luas | Satu masalah per prompt; kembalikan ke commit GitHub terakhir bila perlu |

---

## 12. Lampiran A — Struktur data.json

```text
data.json
├── meta
│   ├── sumber              : asal data
│   ├── log                 : statistik pembersihan data (baris_awal 1083, kode_unik_material 712, tx_asis 1809, …)
│   ├── metrics             : hasil uji k, silhouette, DBI, ARI untuk K-Means (kelompok AKTIF dan TIDAK BERGERAK)
│   ├── segmen[]            : {id, nama, grup, n, kg, stok_med, frek_med, keluar_med, hari_med, lok_mean}
│   ├── aksi                : ringkasan label rekomendasi
│   └── n_proyek_anon       : jumlah proyek yang namanya disamarkan
├── rows[1083]              : [no, alamat, rak, posisi, level, material, kode, kode_asli, qty_kg, keterangan, flag, masalah]
│                             contoh: [1, "R1-KI-L1", 1, "Kiri", 1, "Wool", "B-22", "B-22", 5.7, "", null, null]
│                             flag "MERAH"/"KUNING" → 110 baris masuk daftar Opname
└── codes[712]              : satu objek per kode × material
                              m material · k kode · sp spesifikasi · q stok awal · nl jumlah alamat
                              fl jumlah baris berflag · seg segmen (A1 A2 A3 D1 D2 B H V)
                              fk frekuensi keluar · tk total keluar kg · lk tanggal keluar terakhir
                              sb saran beli kg · h riwayat ledger lama [tanggal, masuk, keluar, keterangan, ada_bukti]
```

Segmen: **A1** Aktif · pemakaian sesekali · **A2** Aktif · perputaran tinggi (definisi "warna rutin" untuk R14) · **A3** Aktif · stok berlebih · **D1** Tidak bergerak · sisa kecil · **D2** Tidak bergerak · volume besar · **B** Belum ada riwayat · **H** Habis · **V** Qty belum diketahui.

---

## 13. Sumber

- Google AI Studio — Build apps in Google AI Studio: <https://ai.google.dev/gemini-api/docs/aistudio-build-mode>
- Google AI Studio — Deploying from Google AI Studio (Starter Tier, Publish, custom URL): <https://ai.google.dev/gemini-api/docs/aistudio-deploying>
- Firebase — Add Cloud Firestore and Authentication to your Google AI Studio app: <https://firebase.google.com/docs/ai-assistance/ai-studio-integration>
- Google Codelabs — Launch your to-do web app with AI (contoh Build mode + Firestore + Cloud Run): <https://codelabs.developers.google.com/codelabs/cloud-run/launch-your-to-do-web-app-with-ai>
- Prototipe asal: artifact Claude "SIGB FloorStudio" (`index.html`, `data.json`)
- Laporan Tugas Besar KMS Pertemuan 9 (Other Knowledge Capture Techniques) dan Pertemuan 11 (Knowledge Codification)
