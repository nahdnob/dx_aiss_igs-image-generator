# IGS Image Generator (Nameplate)

Aplikasi untuk memotret nameplate, meluruskan foto, membaca teks otomatis (OCR), lalu mengunduh gambar PNG 1596×934.
Semua proses berjalan di perangkat. Tidak ada server, database, atau login.

Aplikasi ini berbentuk **PWA**: di-host sekali di Netlify, di-install di PC/HP seperti aplikasi biasa, dan setelah itu **bisa dipakai offline**.

---

## Daftar isi

1. [Persiapan (sekali saja)](#1-persiapan-sekali-saja)
2. [Mengedit aplikasi](#2-mengedit-aplikasi)
3. [Mau mengubah apa, edit di mana](#3-mau-mengubah-apa-edit-di-mana)
4. [Upload revisi ke Netlify](#4-upload-revisi-ke-netlify)
5. [Upload pertama kali & install di perangkat](#5-upload-pertama-kali--install-di-perangkat)
6. [Daftar perintah](#6-daftar-perintah)
7. [Struktur folder](#7-struktur-folder)
8. [Tes OCR](#8-tes-ocr)
9. [Masalah yang sering terjadi](#9-masalah-yang-sering-terjadi)
10. [Simpan di GitHub & pakai di komputer lain](#10-simpan-di-github--pakai-di-komputer-lain)

---

## 1. Persiapan (sekali saja)

1. Instal **Node.js** versi LTS dari <https://nodejs.org>.
   Cek: buka Command Prompt / Terminal, ketik `node -v` → harus muncul nomor versi (20 atau lebih baru).
2. Instal **VS Code** dari <https://code.visualstudio.com>.
3. Ambil kode proyek, pilih salah satu:
   - **Dari GitHub** (perlu **Git** dari <https://git-scm.com>):

     ```bash
     git clone https://github.com/nahdnob/dx_aiss_igs-image-generator.git
     ```

     Lihat juga [bagian 10](#10-simpan-di-github--pakai-di-komputer-lain).
   - **Dari file zip**: ekstrak `nameplate-app.zip`, misalnya ke `D:\proyek\nameplate-app`.
4. Di VS Code: **File → Open Folder** → pilih folder proyek tersebut.
5. Buka terminal: **Terminal → New Terminal**, lalu jalankan:

   ```bash
   npm install
   ```

   Butuh internet, ±1–2 menit. Akan muncul folder `node_modules` (jangan diedit atau dihapus).
6. Jalankan `npm run dev` untuk memastikan aplikasi jalan (lihat bagian 2).
   Kalau ingin deploy ke Netlify dari PC ini, lakukan juga persiapan Netlify CLI di [bagian 4](#langkah-3-upload).

---

## 2. Mengedit aplikasi

Jalankan mode edit:

```bash
npm run dev
```

Buka **http://localhost:5173** di Chrome/Edge.
Setiap kali Anda menyimpan file (**Ctrl + S**), browser langsung menampilkan perubahannya.

Berhenti: tekan **Ctrl + C** di terminal.

> **Tips:** proyek ini memakai **git**. Sebelum mengubah banyak hal, simpan titik aman:
> `git add -A` lalu `git commit -m "keterangan"`. Kalau hasilnya kacau, lihat perubahan dengan
> `git diff`, atau batalkan semua perubahan yang belum di-commit dengan `git restore .`.

---

## 3. Mau mengubah apa, edit di mana

### Teks & isi gambar PNG → `src/config/template.js`

| Yang ingin diubah | Bagian di `src/config/template.js` |
|---|---|
| Judul di gambar ("Nameplate") | `TEMPLATE.title` |
| Teks 3 kotak poin cek (oranye) | `TEMPLATE.notes` |
| Nomor titik cek (angka di lingkaran & nama file, mis. `1800-1.png`) | `TEMPLATE.checkpoint` |
| Posisi & ukuran nameplate besar di gambar | `TEMPLATE.plate` |
| Posisi gambar ECU | `TEMPLATE.ecuArea` |
| Posisi nameplate kecil di oval ECU | `TEMPLATE.ecuLabel` |
| Kotak merah bila baris teks tidak terdeteksi | `TEMPLATE.defaultBoxes` |
| Warna bingkai, latar biru, kotak oranye, merah | `COL` |
| Area foto yang dibaca OCR | `OCR.roi` di **`src/config/app.js`** |
| Area foto untuk membaca warna plat | `COLOR` di **`src/config/app.js`** |

Contoh mengubah teks poin cek:

```js
notes: [
    'Nameplate tidak terlepas, terbalik, miring, geser, double, atau bubble.',
    'P/No. Denso benar sesuai kanban. ...',
    'Authorization number benar, ...',
],
```

Teks yang panjang otomatis dipecah menjadi 2 baris.

### Tampilan aplikasi

| Yang ingin diubah | File |
|---|---|
| Warna tema (tombol, judul, langkah aktif) | `src/styles/app.css` → blok `@theme`, baris `--color-acc…` |
| Tulisan di halaman: judul, petunjuk, label tombol & kolom | `index.html` |
| Logo di header | timpa `src/assets/images/logo.png` (persegi, mis. 128×128 px) |
| Gambar ECU | timpa `src/assets/images/ecu.webp` (nama file harus sama) |

### Aplikasi saat di-install

| Yang ingin diubah | File |
|---|---|
| Ikon aplikasi (desktop / home screen) | timpa file di `public/icons/` dengan ukuran yang sama: `icon-192.png` (192×192), `icon-512.png` (512×512), `maskable-512.png` (512×512, logo di tengah ±80%, latar penuh tanpa transparan), `apple-touch-icon.png` (180×180, latar penuh), `favicon-32.png` (32×32) |
| Nama & deskripsi aplikasi | `vite.config.js` → bagian `manifest` (`name`, `short_name`, `description`) |
| Warna bilah judul aplikasi | `vite.config.js` → `theme_color` dan meta `theme-color` |

### Logika (perlu sedikit pemrograman)

| Yang ingin diubah | File |
|---|---|
| Nama warna & batas tiap warna (Merah, Biru, …) | `src/services/image/plate-color.js` → fungsi `colorName()` |
| Daftar pilihan warna di kolom form | `index.html` → `<datalist id="colorList">` |
| Format Part Number, Customer P/No., Authorization | `src/services/ocr/parse.js` (setelah itu jalankan `npm test`) |
| Gambar PNG: letak panah, simbol R, tulisan Part Number/Authorization | `src/services/output/nameplate-image.js` → fungsi `draw()` |
| Kolom wajib sebelum download | `src/steps/step3-result.js` → fungsi `validate()` |
| Pengaturan kamera | `src/steps/step1-photo.js` (ukuran foto maksimal: `MAX_SOURCE_PX` di `src/config/app.js`) |

---

## 4. Upload revisi ke Netlify

### Langkah 1: Build

```bash
npm run build:pwa
```

Hasilnya ada di folder **`dist-pwa`** di dalam folder proyek.

### Langkah 2 (opsional): Cek di PC sendiri

```bash
npm run preview:pwa
```

Buka **http://localhost:4173**, cek semuanya sudah sesuai. Berhenti: **Ctrl + C**.

### Langkah 3: Upload

#### Cara cepat: satu perintah (Netlify CLI)

```bash
npm run deploy
```

Perintah ini menjalankan `build:pwa`, lalu meng-upload `dist-pwa` ke situs yang sudah ada
(langsung **Published**). Langkah 1 di atas tidak perlu dijalankan terpisah.

- `npm run deploy:preview` → upload ke alamat percobaan (draft), situs utama tidak berubah.
- **Persiapan sekali saja di setiap PC** (butuh browser):
  1. `npx netlify login` → izinkan di browser yang terbuka.
  2. `npx netlify link` → pilih situs yang sudah ada (mis. `igs-nameplate`).
     Hasilnya tersimpan di folder `.netlify/` (tidak ikut git).

#### Cara manual: seret folder

1. Login ke <https://app.netlify.com>.
2. Klik situs Anda (mis. `igs-nameplate`).
3. Buka tab **Deploys**.
4. **Seret folder `dist-pwa`** ke kotak bertuliskan *"Drag and drop your site output folder here"*.
5. Tunggu sampai status **Published**.

> ⚠️ **Jangan** upload revisi lewat `app.netlify.com/drop`. Cara itu membuat **situs baru
> dengan alamat baru**, sehingga perangkat yang sudah meng-install tidak ikut ter-update.

### Langkah 4: Perangkat ter-update otomatis

Saat aplikasi dibuka dalam kondisi **online**, versi baru otomatis diunduh dan dipakai. Tidak perlu install ulang.

Pengecualian: kalau Anda mengganti **ikon aplikasi**, ikon di desktop/home screen kadang baru berubah setelah aplikasinya di-uninstall lalu di-install ulang.

### Versi cadangan satu file (opsional)

```bash
npm run build
```

Hasilnya `dist/index.html`. File ini bisa dibuka langsung tanpa install atau hosting.
Kekurangannya: OCR butuh internet, dan kamera langsung tidak tersedia (pakai tombol "Ambil foto / pilih gambar").

---

## 5. Upload pertama kali & install di perangkat

Hanya dilakukan sekali, saat aplikasi belum pernah di-upload.

1. Jalankan `npm run build:pwa` (atau pakai `nameplate-pwa-siap-upload.zip` yang sudah diekstrak).
2. Buka <https://app.netlify.com/drop>, login, lalu seret folder `dist-pwa` ke halaman itu.
3. Anda akan mendapat alamat `https://….netlify.app`.
   Untuk mengganti nama: **Site configuration → Change site name** (mis. `igs-nameplate`).
4. Di **setiap PC/HP**, buka alamat tersebut **saat online**, lalu tunggu sampai muncul
   notifikasi **"✓ Siap dipakai offline"** di pojok kanan bawah (hilang sendiri setelah beberapa detik,
   dan hanya muncul sekali). Setelah itu install:
   - **PC (Chrome/Edge):** ikon install di ujung kanan address bar → **Install**.
   - **Android (Chrome):** menu **⋮** → **Instal aplikasi** / **Tambahkan ke layar utama**.
   - **iPhone (Safari):** tombol **Share** → **Add to Home Screen**.
5. Buka lewat ikon IGS. Aplikasi berjalan **tanpa internet**, termasuk OCR.

---

## 6. Daftar perintah

Semua dijalankan di terminal VS Code, di dalam folder proyek.

| Perintah | Fungsi |
|---|---|
| `npm install` | Instal kebutuhan proyek (sekali, atau setelah `package.json` berubah) |
| `npm run dev` | Mode edit, buka http://localhost:5173 |
| `npm run build:pwa` | Build aplikasi PWA → folder `dist-pwa` (untuk Netlify) |
| `npm run deploy` | Build PWA + upload langsung ke situs Netlify (perlu `netlify login` & `link` sekali) |
| `npm run deploy:preview` | Sama, tapi ke alamat percobaan (situs utama tidak berubah) |
| `npm run preview:pwa` | Coba hasil `dist-pwa` di http://localhost:4173 |
| `npm run build` | Build versi satu file → `dist/index.html` |
| `npm test` | Tes cepat: parser OCR, greyscale, warna (tanpa foto) |
| `npm run test:ocr` | Tes OCR + warna dengan foto asli di `samples/` (butuh Chrome/Edge) |
| `npm run format` | Rapikan format kode |

---

## 7. Struktur folder

```
nameplate-app/
├─ index.html                  tampilan halaman (3 langkah)                ≈ resources/views
├─ vite.config.js              pengaturan build & manifest PWA (nama, warna, ikon)
├─ jsconfig.json               supaya VS Code paham import '@/...'
├─ package.json                daftar perintah & library                   ≈ composer.json
│
├─ src/                                                                    ≈ app/
│  ├─ main.js                  titik awal: menyambung langkah 1 → 2 → 3   ≈ bootstrap/app.php
│  │
│  ├─ config/                                                              ≈ config/
│  │  ├─ template.js           ← PALING SERING DIEDIT: teks, posisi, warna gambar PNG
│  │  └─ app.js                ukuran foto, kamera, area OCR & area baca warna
│  │
│  ├─ steps/                   mengatur tampilan tiap langkah              ≈ Controllers
│  │  ├─ wizard.js             penunjuk langkah 1-2-3, tombol kembali, pesan error
│  │  ├─ step1-photo.js        langkah 1: kamera / pilih file
│  │  ├─ step2-crop.js         langkah 2: tarik 4 titik sudut, lalu luruskan
│  │  └─ step3-result.js       langkah 3: slider, OCR & warna → kolom, validasi, download
│  │
│  ├─ services/                logika murni, tidak mengubah tampilan      ≈ app/Services
│  │  ├─ image/
│  │  │  ├─ warp.js            meluruskan foto
│  │  │  ├─ imaging.js         perjelas gambar + fungsi bantu piksel
│  │  │  ├─ plate-layout.js    deteksi posisi baris P/No. & auth
│  │  │  └─ plate-color.js     membaca warna plat (kolom Warna)
│  │  ├─ ocr/
│  │  │  ├─ index.js           menjalankan OCR (Tesseract)
│  │  │  ├─ segment.js         memotong gambar per karakter untuk OCR
│  │  │  └─ parse.js           teks hasil OCR → isi kolom
│  │  └─ output/
│  │     └─ nameplate-image.js menggambar PNG output
│  │
│  ├─ support/                 fungsi bantu umum                          ≈ helpers
│  │  ├─ dom.js                $('id') = document.getElementById
│  │  └─ download.js           menyimpan file PNG
│  │
│  ├─ pwa/
│  │  ├─ register.js           mode offline & toast "Siap dipakai offline" (lama tampil: HIDE_AFTER_MS)
│  │  └─ register-stub.js      pengganti register.js untuk build satu file (jangan diubah)
│  │
│  ├─ styles/app.css           warna tema aplikasi & gaya tombol/form     ≈ resources/css
│  └─ assets/
│     ├─ images/               logo.png (header), ecu.webp (gambar ECU)
│     └─ fonts/                rc.woff2 (font judul & poin cek)
│
├─ public/                     disalin apa adanya ke hasil build           ≈ public/
│  ├─ icons/                   ikon aplikasi saat di-install
│  └─ ocr/                     file OCR (dibuat otomatis, jangan diedit)
├─ scripts/
│  ├─ copy-ocr.mjs             menyalin file OCR ke public/ocr (otomatis)
│  └─ test-ocr.mjs             menjalankan npm run test:ocr
├─ tests/
│  ├─ unit/                    tes cepat parser OCR, greyscale, warna      ≈ tests/Unit
│  └─ ocr/                     tes dengan foto asli                        ≈ tests/Feature
│     ├─ cases.json            daftar foto, 4 titik sudut, nilai yang benar
│     ├─ ocr-check.html        halaman uji (dipakai test-ocr.mjs)
│     └─ ocr-check.js          isi halaman uji: luruskan → perjelas → OCR + warna
├─ samples/                    foto nameplate untuk test:ocr
│
├─ node_modules/               dibuat oleh npm install (jangan diedit)     ≈ vendor/
├─ dist/                       hasil npm run build (jangan diedit)
└─ dist-pwa/                   hasil npm run build:pwa → ini yang di-upload
```

### Aturan sederhana

- **`steps/`** boleh menyentuh HTML (tombol, kolom, pesan). Isinya: ambil input → panggil service → tampilkan hasil.
- **`services/`** tidak boleh mengubah tampilan (tidak memakai `$()`), cukup terima data lalu kembalikan hasil.
  Dengan begitu logikanya bisa dites seperti `tests/unit/ocr-parse.test.js`.
- **Import pakai `@/`**, artinya folder `src/`. Contoh: `import { TEMPLATE } from '@/config/template.js'`.
  Tidak perlu menghitung `../../`.

Folder `node_modules`, `dist`, `dist-pwa`, dan `public/ocr` dibuat otomatis.
Boleh dihapus kapan saja; akan dibuat ulang oleh `npm install` / `npm run build:pwa`.

---

## 8. Tes OCR

Ada dua jenis tes:

| Perintah | Isi | Waktu |
|---|---|---|
| `npm test` | Tes cepat fungsi-fungsi (parser, greyscale, warna) dengan data buatan | ±1 detik |
| `npm run test:ocr` | Seluruh proses aplikasi dengan **foto asli**: luruskan → perjelas → OCR + warna | ±10 detik |

Jalankan **keduanya** setiap selesai mengubah file di `src/services/`.

### Tes dengan foto asli (`npm run test:ocr`)

```bash
npm run test:ocr                 # semua foto
npm run test:ocr -- blue green   # hanya foto yang namanya mengandung "blue" / "green"
npm run test:ocr -- -v           # tampilkan juga teks mentah OCR
```

Contoh hasil:

```
✓ blue-plate.jpg  (warna rgb(14,98,164) · 598 ms)
    ✓ Biru  |  ✓ BF6-H594A-11  |  ✓ JK039100-0084  |  ✓ TBDY08
✗ purple-plate.jpg  (warna rgb(114,102,151) · 836 ms)
    ✗ Warna: Ungu → harus Biru  |  ✓ B64-H594A-01  |  ✓ JK039100-0044  |  ✓ TBDY04

Benar 27/28 kolom
```

Kolom yang salah ditandai ✗ beserta teks mentah OCR-nya, supaya kelihatan di tahap mana salahnya.

**Menambah foto baru** (mis. plat yang salah baca di lapangan):

1. Simpan foto di folder `samples/`, mis. `samples/yellow-plate.jpg`.
2. Cari koordinat piksel 4 sudut label di foto (kiri-atas, kanan-atas, kanan-bawah, kiri-bawah).
   Cara mudah: buka foto di Paint, arahkan kursor ke sudut, baca angka di pojok kiri bawah Paint.
3. Tambahkan ke `tests/ocr/cases.json`:

   ```json
   {
       "file": "yellow-plate.jpg",
       "corners": [[230, 180], [1760, 185], [1760, 960], [230, 958]],
       "expect": { "color": "Kuning", "code": "B63-H594A-11", "pn": "JK039100-0064", "auth": "TBDY06" }
   }
   ```

   Foto yang sudah lurus (hanya plat): isi `"corners": null`.
4. Jalankan `npm run test:ocr`, perbaiki kode sampai semua ✓.

Catatan:
- Foto di `samples/` ikut masuk git, jadi tes bisa dijalankan di komputer mana pun.
  Kecilkan dulu foto yang sangat besar (lebar ±1920 px sudah cukup) supaya repo tidak membengkak.
  Kasus yang fotonya tidak ada akan dilewati.
- Kalau uji macet, skrip berhenti sendiri setelah 5 menit dan menampilkan pesan error dari browser.
  Batas waktu bisa diubah, mis. `$env:OCR_TIMEOUT = 120` (detik).
- Butuh Chrome atau Edge terinstal. Kalau terpasang di lokasi lain, set dulu lokasinya,
  mis. di PowerShell: `$env:OCR_BROWSER = "D:\chrome\chrome.exe"`.

### Tes cepat parser (`npm test`)

Kalau ada hasil baca yang salah di lapangan:

1. Di aplikasi, buka panel **"Teks mentah hasil baca"** dan salin teksnya.
2. Tambahkan sebagai kasus baru di `tests/unit/ocr-parse.test.js`, contoh:

   ```js
   it('kasus lapangan 7 Des', () => {
       expect(parsePN('teks mentah yang tadi disalin')).toBe('JK039100-1800');
   });
   ```

3. Perbaiki `src/services/ocr/parse.js` sampai `npm test` lulus semua, lalu cek juga `npm run test:ocr`.

Catatan: saat ini teks huruf panjang seperti "DENSO INDONESIA" masih bisa terbaca sebagai
Part Number palsu (perilaku dari versi awal, ditandai di file tes).

---

## 9. Masalah yang sering terjadi

| Masalah | Solusi |
|---|---|
| `'npm' is not recognized` | Node.js belum terinstal, atau VS Code perlu ditutup lalu dibuka lagi setelah instal Node.js. |
| `npm run dev` error "Tidak ditemukan: node_modules/..." | Jalankan `npm install` dulu. |
| Perubahan tidak muncul setelah upload | Buka aplikasi dalam kondisi online, tutup, lalu buka lagi. Di browser bisa juga tekan Ctrl + Shift + R. |
| Tombol "Install" tidak muncul | Pastikan dibuka lewat alamat `https://…netlify.app` (bukan file), di Chrome/Edge. Kalau sudah ter-install, tombolnya memang tidak muncul lagi. |
| "Kamera langsung tidak tersedia" | Kamera langsung hanya jalan lewat HTTPS. Di versi satu file, pakai tombol "Ambil foto / pilih gambar". |
| OCR tidak jalan saat offline | Aplikasi belum tersimpan penuh. Buka sekali saat online dan tunggu toast "✓ Siap dipakai offline" di pojok kanan bawah. Kalau toast muncul lagi saat dibuka, berarti simpanan offline sempat terhapus dan sedang diunduh ulang. |
| Upload revisi malah dapat alamat baru | Upload lewat tab **Deploys** di situs yang sudah ada, bukan lewat `app.netlify.com/drop`. |
| `git push` error `'origin' does not appear to be a git repository` | Repo belum dihubungkan ke GitHub. Lihat [bagian 10](#10-simpan-di-github--pakai-di-komputer-lain), langkah "Upload pertama kali". |
| `git push` ditolak (`rejected`, `fetch first`) | Ada perubahan di GitHub yang belum ada di PC ini. Jalankan `git pull` dulu, lalu `git push` lagi. |

---

## 10. Simpan di GitHub & pakai di komputer lain

GitHub dipakai untuk **menyimpan kode** dan memindahkannya ke komputer lain.
Untuk sekadar **memakai** aplikasinya tidak perlu GitHub: cukup buka alamat Netlify-nya (lihat bagian 5).

### Yang ikut dan tidak ikut ke GitHub

Folder berikut sengaja **tidak** di-upload (diatur di `.gitignore`) karena bisa dibuat ulang:

| Folder | Dibuat ulang dengan |
|---|---|
| `node_modules/` | `npm install` |
| `public/ocr/` | otomatis saat `npm run dev` / `npm run build:pwa` |
| `dist/`, `dist-pwa/` | `npm run build` / `npm run build:pwa` |
| `.netlify/` | `npx netlify link` (lihat bagian 4) |

Semua kode, gambar, ikon, dan foto di `samples/` **ikut** ter-upload.

> ⚠️ Foto di `samples/` ikut ter-upload. Kalau isinya tidak boleh dilihat orang lain, buat repo
> **Private**, jangan Public.

### Upload pertama kali (sekali saja)

1. Buka <https://github.com/new> dan login.
2. Isi **Repository name**, mis. `dx_aiss_igs-image-generator`, lalu pilih **Private**.
3. **Jangan** centang *Add a README*, *.gitignore*, atau *license* (proyek ini sudah punya isinya sendiri).
4. Klik **Create repository**.
5. Di terminal VS Code, di folder proyek:

   ```bash
   git remote add origin https://github.com/nahdnob/dx_aiss_igs-image-generator.git
   git push -u origin main
   ```

   Saat push pertama akan muncul jendela login GitHub di browser. Setelah login, PC ini akan mengingatnya.

### Upload perubahan berikutnya

```bash
git add -A
git commit -m "keterangan perubahan"
git push
```

### Memakai di komputer lain

1. Instal **Git**, **Node.js** (LTS, versi 20+), dan **VS Code**.
2. Jalankan:

   ```bash
   git clone https://github.com/nahdnob/dx_aiss_igs-image-generator.git
   cd dx_aiss_igs-image-generator
   npm install
   npm run dev
   ```

3. Kalau juga mau deploy ke Netlify dari komputer itu: `npx netlify login` lalu `npx netlify link`
   (sekali saja), setelah itu `npm run deploy`.

### Bekerja di lebih dari satu komputer

Supaya perubahan tidak bentrok:

- **Sebelum mulai bekerja:** `git pull` (ambil perubahan terbaru dari GitHub).
- **Setelah selesai:** `git add -A`, `git commit -m "..."`, lalu `git push`.
- Setelah `git pull`, kalau `package.json` ikut berubah, jalankan `npm install` lagi.
