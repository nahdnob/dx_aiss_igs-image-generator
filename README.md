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
8. [Tes parser OCR](#8-tes-parser-ocr)
9. [Masalah yang sering terjadi](#9-masalah-yang-sering-terjadi)

---

## 1. Persiapan (sekali saja)

1. Instal **Node.js** versi LTS dari <https://nodejs.org>.
   Cek: buka Command Prompt / Terminal, ketik `node -v` → harus muncul nomor versi (20 atau lebih baru).
2. Instal **VS Code** dari <https://code.visualstudio.com>.
3. Ekstrak `nameplate-app.zip`, misalnya ke `D:\proyek\nameplate-app`.
4. Di VS Code: **File → Open Folder** → pilih folder `nameplate-app`.
5. Buka terminal: **Terminal → New Terminal**, lalu jalankan:

   ```bash
   npm install
   ```

   Butuh internet, ±1–2 menit. Akan muncul folder `node_modules` (jangan diedit atau dihapus).

---

## 2. Mengedit aplikasi

Jalankan mode edit:

```bash
npm run dev
```

Buka **http://localhost:5173** di Chrome/Edge.
Setiap kali Anda menyimpan file (**Ctrl + S**), browser langsung menampilkan perubahannya.

Berhenti: tekan **Ctrl + C** di terminal.

> **Tips:** sebelum mengubah banyak hal, salin dulu folder proyek sebagai cadangan,
> misalnya `nameplate-app-backup-2026-12-07`.

---

## 3. Mau mengubah apa, edit di mana

### Teks & isi gambar PNG → `src/config.js`

| Yang ingin diubah | Bagian di `src/config.js` |
|---|---|
| Judul di gambar ("Nameplate") | `TEMPLATE.title` |
| Teks 3 kotak poin cek (oranye) | `TEMPLATE.notes` |
| Nomor titik cek (angka di lingkaran & nama file, mis. `1800-1.png`) | `TEMPLATE.checkpoint` |
| Posisi & ukuran nameplate besar di gambar | `TEMPLATE.plate` |
| Posisi gambar ECU | `TEMPLATE.ecuArea` |
| Posisi nameplate kecil di oval ECU | `TEMPLATE.ecuLabel` |
| Kotak merah bila baris teks tidak terdeteksi | `TEMPLATE.defaultBoxes` |
| Warna bingkai, latar biru, kotak oranye, merah | `COL` |
| Area foto yang dibaca OCR | `OCR.roi` |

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
| Warna tema (tombol, judul, langkah aktif) | `src/style.css` → blok `@theme`, baris `--color-acc…` |
| Tulisan di halaman: judul, petunjuk, label tombol & kolom | `index.html` |
| Logo di header | timpa `src/assets/logo.png` (persegi, mis. 128×128 px) |
| Gambar ECU | timpa `src/assets/ecu.webp` (nama file harus sama) |

### Aplikasi saat di-install

| Yang ingin diubah | File |
|---|---|
| Ikon aplikasi (desktop / home screen) | timpa file di `pwa-public/icons/` dengan ukuran yang sama: `icon-192.png` (192×192), `icon-512.png` (512×512), `maskable-512.png` (512×512, logo di tengah ±80%, latar penuh tanpa transparan), `apple-touch-icon.png` (180×180, latar penuh), `favicon-32.png` (32×32) |
| Nama & deskripsi aplikasi | `vite.config.js` → bagian `manifest` (`name`, `short_name`, `description`) |
| Warna bilah judul aplikasi | `vite.config.js` → `theme_color` dan meta `theme-color` |

### Logika (perlu sedikit pemrograman)

| Yang ingin diubah | File |
|---|---|
| Format Part Number, kode atas, Authorization | `src/ocr/parse.js` (setelah itu jalankan `npm test`) |
| Gambar PNG: letak panah, simbol R, tulisan Part Number/Authorization | `src/render.js` → fungsi `draw()` |
| Kolom wajib sebelum download | `src/main.js` → fungsi `validate()` |
| Pengaturan kamera | `src/camera.js` |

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
| `npm run preview:pwa` | Coba hasil `dist-pwa` di http://localhost:4173 |
| `npm run build` | Build versi satu file → `dist/index.html` |
| `npm test` | Jalankan tes parser OCR |
| `npm run format` | Rapikan format kode |

---

## 7. Struktur folder

```
nameplate-app/
├─ index.html              tampilan halaman (3 langkah)
├─ vite.config.js          pengaturan build & manifest PWA (nama, warna, ikon)
├─ package.json            daftar perintah & library
├─ src/
│  ├─ config.js            ← PALING SERING DIEDIT: teks, posisi, warna gambar, area OCR
│  ├─ style.css            warna tema aplikasi & gaya tombol/form
│  ├─ main.js              alur langkah 1-3, validasi, download
│  ├─ camera.js            langkah 1: kamera / pilih file
│  ├─ editor.js            langkah 2: tarik 4 titik sudut
│  ├─ warp.js              meluruskan foto
│  ├─ imaging.js           perjelas gambar (kecerahan, kontras, ketajaman)
│  ├─ layout.js            deteksi posisi baris P/No. & auth
│  ├─ render.js            menggambar PNG output
│  ├─ pwa.js               mode offline & toast "Siap dipakai offline" (lama tampil: HIDE_AFTER_MS)
│  ├─ pwa-stub.js          pengganti pwa.js untuk build satu file (jangan diubah)
│  ├─ dom.js               fungsi bantu
│  ├─ ocr/
│  │  ├─ index.js          menjalankan OCR (Tesseract)
│  │  ├─ segment.js        memotong gambar per karakter untuk OCR
│  │  └─ parse.js          teks hasil OCR → isi kolom
│  └─ assets/
│     ├─ logo.png          logo di header
│     ├─ ecu.webp          gambar ECU
│     └─ rc.woff2          font judul & poin cek
├─ pwa-public/
│  ├─ icons/               ikon aplikasi saat di-install
│  └─ ocr/                 file OCR (dibuat otomatis, jangan diedit)
├─ scripts/copy-ocr.mjs    menyalin file OCR (otomatis)
├─ tests/parse.test.js     tes parser OCR
│
├─ node_modules/           dibuat oleh npm install (jangan diedit)
├─ dist/                   hasil npm run build (jangan diedit)
└─ dist-pwa/               hasil npm run build:pwa → ini yang di-upload
```

Folder `node_modules`, `dist`, `dist-pwa`, dan `pwa-public/ocr` dibuat otomatis.
Boleh dihapus kapan saja; akan dibuat ulang oleh `npm install` / `npm run build:pwa`.

---

## 8. Tes parser OCR

```bash
npm test
```

Kalau ada hasil baca yang salah di lapangan:

1. Di aplikasi, buka panel **"Teks mentah hasil baca"** dan salin teksnya.
2. Tambahkan sebagai kasus baru di `tests/parse.test.js`, contoh:

   ```js
   it('kasus lapangan 7 Des', () => {
       expect(parsePN('teks mentah yang tadi disalin')).toBe('JK039100-1800');
   });
   ```

3. Perbaiki `src/ocr/parse.js` sampai `npm test` lulus semua.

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
