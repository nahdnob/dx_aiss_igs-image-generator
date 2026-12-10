# Panduan Memahami Struktur Project IGS Image Generator

Dokumen ini menjelaskan fungsi setiap folder dan file penting pada project **IGS Image Generator** agar mudah dipelajari. Project ini adalah aplikasi web PWA yang berjalan sepenuhnya di browser, tanpa backend atau database.

## Gambaran alur aplikasi

1. Pengguna memilih atau memotret nameplate pada langkah 1.
2. Pengguna mengatur empat sudut nameplate pada langkah 2.
3. Foto diluruskan menjadi `1032 × 528` piksel.
4. Pada langkah 3, aplikasi:
   - mengatur kecerahan, kontras, dan ketajaman;
   - mendeteksi layout nameplate;
   - mendeteksi warna plat;
   - menjalankan OCR Tesseract untuk membaca kode, Part Number, dan Authorization;
   - membuat preview gambar akhir berukuran `1596 × 934`;
   - mengunduh hasil sebagai PNG.

Alur kode dimulai dari `src/main.js`, lalu disambungkan ke modul-modul di `src/steps/`.

---

## Struktur utama

```text
igs-image-generator-app/
|-- index.html
|-- package.json
|-- package-lock.json
|-- vite.config.js
|-- jsconfig.json
|-- netlify.toml
|-- README.md
|-- src/
|-- public/
|-- scripts/
|-- tests/
|-- samples/
|-- dist/
|-- dist-pwa/
|-- .netlify/
`-- node_modules/
```

---

## Penjelasan file di akar project

### `index.html`

Berisi struktur tampilan aplikasi:

- header dan logo;
- penunjuk langkah 1, 2, dan 3;
- panel kamera dan pemilihan foto;
- kanvas untuk mengatur sudut nameplate;
- form Customer P/No., Part Number, Authorization, dan Warna;
- slider kecerahan, kontras, dan ketajaman;
- area preview PNG;
- tombol kembali, OCR ulang, dan download.

File ini lebih tepat dipakai untuk mengubah teks halaman dan elemen HTML. Gaya visual halaman diatur di `src/styles/app.css`.

### `vite.config.js`

Konfigurasi proses build Vite. File ini mengatur:

- alias import `@/` agar menunjuk ke folder `src/`;
- Tailwind CSS;
- build versi satu file ke `dist/`;
- build PWA ke `dist-pwa/`;
- nama, warna, dan ikon aplikasi instalasi;
- caching offline melalui Workbox;
- daftar file yang boleh disimpan oleh service worker.

Project memiliki dua mode build:

- mode biasa: menghasilkan satu file `dist/index.html`;
- mode PWA: menghasilkan aplikasi yang dapat di-install dan memakai file offline.

### `package.json`

Berisi nama project, versi, library, dan perintah npm.

Perintah utama:

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan mode pengembangan |
| `npm run build` | Membuat versi satu file |
| `npm run build:pwa` | Membuat versi PWA |
| `npm run preview:pwa` | Menguji hasil build PWA |
| `npm run deploy` | Build PWA lalu upload langsung ke situs Netlify produksi |
| `npm run deploy:preview` | Build PWA lalu upload ke alamat draft (situs produksi tidak berubah) |
| `npm test` | Menjalankan unit test |
| `npm run test:ocr` | Menguji OCR menggunakan foto asli |
| `npm run format` | Merapikan kode JavaScript, CSS, dan HTML |

`package.json` juga membedakan:

- `devDependencies`: library untuk proses pengembangan, build, dan deploy (termasuk `netlify-cli`);
- `optionalDependencies`: Tesseract OCR dan data bahasa Inggris.

### `package-lock.json`

Kunci versi semua package yang terpasang. Jangan diedit manual. File ini memastikan `npm install` menghasilkan dependency dengan versi yang konsisten di komputer lain.

### `jsconfig.json`

Konfigurasi editor VS Code untuk mengenali alias `@/` dan JavaScript project. Karena alias juga dikonfigurasi di `vite.config.js`, VS Code dapat membuka lokasi file yang diimpor dengan benar.

### `README.md`

Panduan penggunaan dan operasional project dalam bahasa Indonesia. Membahas instalasi, pengubahan UI dan konfigurasi, build, upload ke Netlify, tes OCR, serta masalah umum.

### `netlify.toml`

Konfigurasi deploy untuk Netlify CLI, mirip file konfigurasi deploy pada project Laravel. File ini mengatur:

- folder yang di-upload: `dist-pwa/`;
- header `Cache-Control: no-cache` untuk `sw.js` dan `manifest.webmanifest`, agar perangkat cepat mengetahui ada versi baru.

Build dilakukan di komputer sendiri (`npm run build:pwa`), bukan di server Netlify. Karena itu file ini tidak berisi perintah build.

---

# Deploy ke Netlify

Situs produksi: `https://igs-image-generator.netlify.app` (nama situs di Netlify: `igs-image-generator`).

## Persiapan sekali di setiap komputer

```bash
npx netlify login
npx netlify link
```

- `login` membuka browser untuk memberi izin akun Netlify.
- `link` menghubungkan folder project ke situs yang **sudah ada** (`igs-image-generator`). Jangan membuat situs baru, karena perangkat yang sudah meng-install aplikasi tidak akan ikut ter-update.
- Cek hasilnya dengan `npx netlify status`.

## Setiap ada revisi

```bash
npm run deploy:preview   # opsional: cek dulu di alamat draft
npm run deploy           # upload ke produksi
```

Alamat draft hanya bisa dibuka di browser yang sedang login ke akun Netlify.

## Setelah deploy

Perangkat yang membuka aplikasi dalam kondisi online otomatis mengunduh versi baru melalui service worker. Tidak perlu install ulang, kecuali:

- ikon aplikasi diganti (ikon di home screen kadang baru berubah setelah install ulang);
- alamat situs berubah (misalnya nama situs diganti di Netlify). Perangkat lama perlu membuka alamat baru dan install ulang.

Cara manual lewat tab **Deploys** di app.netlify.com tetap bisa dipakai sebagai cadangan. Lihat `README.md` bagian 4.

---

# Folder `src/`

Folder `src/` berisi source code utama yang diedit saat mengembangkan aplikasi. Folder ini mirip folder `app/` pada framework Laravel.

## `src/main.js`
  
Titik awal aplikasi. File ini mengimport CSS, PWA, dan semua modul langkah, kemudian menjalankan fungsi inisialisasi:

```text
main.js
  -> initWizard()
  -> initPhotoStep()
  -> initCropStep()
  -> initResultStep()
  -> initPWA()
```

`main.js` tidak sebaiknya berisi logika bisnis yang panjang karena fungsinya hanya menyambungkan modul-modul aplikasi.

## `src/config/`

Berisi nilai konfigurasi yang tidak seharusnya ditulis berulang kali di berbagai file.

### `src/config/app.js`

Mengatur:

- ukuran foto nameplate setelah diluruskan;
- rasio nameplate untuk kotak pemandu kamera;
- batas ukuran foto sumber;
- area pembacaan warna;
- area OCR pada nameplate;
- whitelist karakter OCR;
- lokasi script, worker, engine, dan data bahasa Tesseract.

Kebijakan penting:

- saat dibuka lewat HTTP/HTTPS, OCR memakai file lokal dari folder `public/ocr/`;
- saat dibuka langsung lewat `file://`, OCR mencoba memuat library dari CDN;
- nama dan ukuran output disamakan antara logika aplikasi dan gambar PNG.

### `src/config/template.js`

File yang paling sering diedit untuk mengubah isi gambar output. Mengatur:

- nomor titik cek;
- judul pada PNG;
- tiga teks poin pemeriksaan;
- posisi nameplate besar;
- posisi gambar ECU;
- posisi nameplate kecil pada gambar ECU;
- kotak merah untuk bagian yang tidak terbaca;
- warna bingkai, latar biru, kotak oranye, merah, dan warna pendukung;
- font dan ukuran kanvas logis.

Konstanta `SCALE = 2` mengubah kanvas logis menjadi output berukuran `1596 × 934`.

---

# Folder `src/steps/`

Berisi modul interaksi tampilan untuk tiga langkah aplikasi. Modul di folder ini boleh membaca dan mengubah elemen HTML.

## `src/steps/wizard.js`

Mengatur:

- penanda langkah 1, 2, dan 3;
- tampilan panel aktif;
- penanda langkah yang sudah selesai;
- tombol kembali;
- navigasi antar langkah;
- pesan error singkat di bawah tombol download.

## `src/steps/step1-photo.js`

Mengatur langkah pertama: mengambil atau memilih foto.

Fungsi utamanya:

- membuka stream kamera belakang;
- menampilkan preview video;
- menjepret frame kamera;
- membuat titik sudut awal dari kotak pemandu;
- membuka file gambar dari galeri atau kamera HP;
- mengecilkan gambar sumber agar proses lebih ringan;
- menghentikan kamera saat berpindah halaman atau langkah.

## `src/steps/step2-crop.js`

Mengatur langkah kedua: menyesuaikan empat sudut nameplate.

Fungsi utamanya:

- menggambar foto pada kanvas editor;
- menampilkan titik sudut bernomor;
- mendukung drag dan tap untuk memindahkan titik;
- mereset titik ke posisi semula;
- memutar foto 90 derajat;
- memanggil fungsi warp untuk meluruskan foto.

Urutan titik adalah:

1. kiri atas;
2. kanan atas;
3. kanan bawah;
4. kiri bawah.

## `src/steps/step3-result.js`

Mengatur langkah ketiga: memperjelas foto, OCR, validasi, preview, dan download.

Fungsi utamanya:

- memperbarui preview saat slider berubah;
- mendeteksi layout dan warna plat;
- menjalankan OCR;
- mengisi kolom hasil OCR;
- membedakan hasil otomatis dengan hasil manual;
- memvalidasi kolom wajib;
- menggambar preview PNG;
- mengunduh PNG dengan nama file berdasarkan data form.

Kolom kuning menandai nilai yang berhasil diisi otomatis.

---

# Folder `src/services/`

Berisi logika pemrosesan. Idealnya modul di folder ini tidak mengubah elemen HTML langsung; ia menerima data lalu mengembalikan hasil.

## `src/services/image/`

Berisi fungsi pemrosesan gambar.

### `warp.js`

Meluruskan nameplate dari empat sudut dengan transformasi perspektif. Hasilnya adalah `ImageData` berukuran sesuai `PW × PH`.

### `imaging.js`

Berisi fungsi pemrosesan piksel, antara lain:

- peningkatan kecerahan;
- pengaturan kontras;
- ketajaman;
- grayscale;
- deteksi plat merah;
- fungsi bantu pengolahan piksel.

### `plate-layout.js`

Mendeteksi posisi baris P/No. dan Authorization pada nameplate yang sudah diluruskan. Hasil layout digunakan untuk:

- kotak merah pada output;
- mempersempit posisi OCR Authorization;
- menentukan area teks yang dibaca.

### `plate-color.js`

Membaca warna pita dan tinta nameplate dari sampel piksel, lalu mengubah hasil RGB menjadi nama warna yang dipakai kolom **Warna**.

## `src/services/ocr/`

Berisi pipeline OCR.

### `index.js`

Mengelola worker Tesseract dan membaca tiga nilai utama:

- Customer P/No.;
- Part Number;
- Authorization Number.

Modul ini dapat membaca ulang area yang tidak yakin, memotong gambar, dan memilih hasil berdasarkan voting.

### `segment.js`

Memotong dan memisahkan bagian teks, terutama untuk Authorization Number dan karakter individual.

### `parse.js`

Membersihkan teks OCR dan mengubahnya menjadi format yang diharapkan.

Contoh:

- memisahkan Customer P/No.;
- mengenali format Part Number;
- mengambil Authorization Number;
- melakukan voting terhadap beberapa hasil OCR.

Modul ini perlu diberi unit test saat format parser berubah.

## `src/services/output/`

Berisi pembuatan file hasil.

### `nameplate-image.js`

Menggambar seluruh PNG output:

- latar biru;
- gambar ECU;
- nameplate besar;
- kotak merah pada baris yang tidak terbaca;
- nomor titik cek;
- teks judul;
- tiga teks poin pemeriksaan;
- simbol, panah, dan label Part Number;
- nama file download.

Ukuran kanvas akhir adalah `1596 × 934`.

---

# Folder `src/support/`

Berisi fungsi bantu kecil yang dipakai lintas modul.

## `src/support/dom.js`

Menyediakan helper `$('id')` sebagai singkatan dari `document.getElementById()`.

## `src/support/download.js`

Mengubah atau menyimpan `Blob` PNG menjadi file yang diunduh pengguna.

---

# Folder `src/pwa/`

Berisi integrasi Progressive Web App.

## `src/pwa/register.js`

Digunakan pada build PWA. Tugasnya:

- mendaftarkan service worker;
- mendeteksi pembaruan versi;
- menampilkan notifikasi "Siap dipakai offline";
- mengatur pembaruan aplikasi saat online.

## `src/pwa/register-stub.js`

Pengganti `register.js` untuk build satu file. Karena versi `dist/index.html` tidak memakai service worker, modul ini mencegah build mencoba mengimpor virtual PWA register.

Jangan mengubahnya kecuali memperbaiki sistem build.

---

# Folder `src/styles/`

## `src/styles/app.css`

Berisi:

- konfigurasi Tailwind;
- variabel warna tema;
- gaya wizard dan panel;
- gaya tombol;
- gaya form;
- gaya kanvas dan preview;
- gaya pesan validasi;
- responsif untuk layar laptop dan HP.

Sebaiknya ubah warna tema pada blok `@theme` dan variabel `--color-acc...` daripada mencari semua warna satu per satu.

Saat ini warna utama memakai palet **sky** Tailwind (`#0284c7`). Jika warna utama diganti, samakan juga `theme-color` dan `theme_color` di `vite.config.js` agar bilah judul aplikasi PWA ikut berubah.

---

# Folder `src/assets/`

Berisi aset statis yang di-import oleh JavaScript atau CSS.

## `src/assets/images/`

- `logo.png`: logo pada header aplikasi;
- `ecu.webp`: gambar ECU yang muncul pada PNG output.

Ganti file tanpa mengubah nama jika hanya ingin memperbarui gambar.

## `src/assets/fonts/`

- `rc.woff2`: font khusus yang digunakan pada output gambar.

---

# Folder `public/`

Berisi file statis yang disalin apa adanya ke hasil build PWA. Folder ini tidak perlu dibundel ulang seperti file di `src/`.

## `public/icons/`

Berisi ikon aplikasi:

- `favicon-32.png`;
- `apple-touch-icon.png`;
- `icon-192.png`;
- `icon-512.png`;
- `maskable-512.png`.

File ini menentukan tampilan aplikasi pada browser, desktop, dan home screen ponsel.

## `public/ocr/`

Berisi library Tesseract dan model bahasa Inggris:

- `tesseract.min.js`;
- `worker.min.js`;
- engine WebAssembly pada folder `core/`;
- model OCR pada folder `lang/`.

Folder ini dihasilkan oleh `scripts/copy-ocr.mjs`. Jangan edit isinya langsung.

---

# Folder `scripts/`

Berisi skrip Node.js yang mendukung proses build dan pengujian.

## `scripts/copy-ocr.mjs`

Menyalin file Tesseract dari `node_modules/` ke `public/ocr/`.

Skrip ini dijalankan otomatis sebelum:

- `npm run dev`;
- `npm run build:pwa`;
- `npm run test:ocr`.

Tujuannya agar hasil PWA dapat menyimpan OCR untuk digunakan offline.

## `scripts/test-ocr.mjs`

Menjalankan browser headless untuk menguji seluruh pipeline OCR memakai foto asli.

Skrip ini membaca daftar tes dari `tests/ocr/cases.json`, meluruskan foto, membaca OCR, memeriksa warna, dan menampilkan hasil benar/salah.

---

# Folder `tests/`

Berisi pengujian otomatis.

## `tests/unit/`

Unit test Vitest yang cepat dan tidak memerlukan foto asli.

- `ocr-parse.test.js`: menguji parser hasil OCR;
- `imaging.test.js`: menguji fungsi image processing;
- `plate-color.test.js`: menguji identifikasi warna.

Jalankan dengan:

```bash
npm test
```

## `tests/ocr/`

Pengujian OCR dan integrasi menggunakan halaman browser.

- `cases.json`: daftar foto tes, empat sudut nameplate, dan nilai yang diharapkan;
- `ocr-check.html`: halaman pengujian;
- `ocr-check.js`: menjalankan proses luruskan, pembacaan, dan warna.

Jalankan dengan:

```bash
npm run test:ocr
```

---

# Folder `samples/`

Berisi foto nameplate nyata yang dipakai sebagai data uji OCR. Nama dan isi tiap foto mencerminkan variasi warna atau layout.

Foto di folder ini sebaiknya disimpan dalam ukuran yang wajar, misalnya lebar sekitar `1920` piksel. Foto asli yang terlalu besar membuat repository dan proses pengujian menjadi lambat.

Untuk menambah kasus:

1. Tambahkan foto ke `samples/`.
2. Catat empat sudut nameplate.
3. Tambahkan data ke `tests/ocr/cases.json`.
4. Jalankan `npm run test:ocr`.

---

# Folder hasil build

## `dist/`

Hasil `npm run build`.

Berisi versi satu file, terutama `index.html`, yang sudah memuat CSS dan JavaScript. Versi ini dapat dibuka langsung dari file, tetapi OCR membutuhkan internet karena library Tesseract dimuat dari CDN.

Folder ini jangan diedit manual.

## `dist-pwa/`

Hasil `npm run build:pwa`.

Folder ini harus di-upload ke Netlify untuk instalasi aplikasi dan penggunaan offline. Biasanya cukup lewat `npm run deploy`, yang membuat dan meng-upload folder ini sekaligus. Berisi:

- `index.html`;
- aset JavaScript dan CSS;
- service worker;
- manifest PWA;
- ikon;
- file OCR;
- font, gambar, dan WebAssembly.

Folder ini jangan diedit manual. Perubahan source dilakukan di `src/` atau file konfigurasi.

---

## `.netlify/`

Dibuat oleh `npx netlify link`. Berisi ID situs Netlify yang terhubung di komputer ini, mirip `.env` pada Laravel yang berbeda di tiap komputer.

- tidak ikut git (sudah ada di `.gitignore`);
- jangan diedit manual;
- jika terhapus, jalankan ulang `npx netlify link`.

---

# Folder dependency

## `node_modules/`

Berisi semua library yang terpasang oleh npm. Folder ini dibuat oleh `npm install`.

Aturan:

- jangan diedit manual;
- jangan di-upload ke Netlify;
- jangan dimasukkan sebagai source yang perlu dipelajari utama;
- hapus dan buat ulang hanya bila dependency rusak:

```bash
npm install
```

---

# Alur import kode

Project menggunakan alias `@/` untuk menunjuk ke folder `src/`.

Contoh:

```js
import { TEMPLATE } from '@/config/template.js';
```

Artinya import berasal dari:

```text
src/config/template.js
```

Pola ini menghindari import relatif panjang seperti:

```js
import { TEMPLATE } from '../../config/template.js';
```

---

# Pembagian tanggung jawab

## Aturan arsitektur sederhana

- `steps/`: mengubah tampilan dan menghubungkan input pengguna dengan layanan.
- `services/`: memproses gambar dan teks tanpa mengubah DOM.
- `config/`: menyimpan nilai posisi, ukuran, warna, teks, dan OCR.
- `support/`: menyediakan helper kecil.
- `assets/`: menyimpan logo, ECU, dan font.
- `public/`: menyimpan file statis PWA dan OCR.
- `tests/`: memastikan perubahan parser, warna, gambar, dan OCR tidak merusak aplikasi.

## Jika ingin mengubah aplikasi

| Tujuan perubahan | Lokasi |
|---|---|
| Teks atau layout PNG | `src/config/template.js` |
| Ukuran, kamera, area OCR, atau area warna | `src/config/app.js` |
| Warna tema aplikasi | `src/styles/app.css` |
| Struktur halaman atau form | `index.html` |
| Logika langkah 1 | `src/steps/step1-photo.js` |
| Editor empat sudut | `src/steps/step2-crop.js` |
| Slider, validasi, preview, atau download | `src/steps/step3-result.js` |
| Meluruskan foto | `src/services/image/warp.js` |
| Membaca warna | `src/services/image/plate-color.js` |
| Parser OCR | `src/services/ocr/parse.js` |
| Pipeline OCR | `src/services/ocr/index.js` |
| Isi dan tata letak PNG | `src/services/output/nameplate-image.js` |
| Logo/header | `src/assets/images/logo.png` |
| Gambar ECU | `src/assets/images/ecu.webp` |
| Ikon aplikasi install | `public/icons/` |
| Nama dan warna PWA | `vite.config.js` |
| Pengaturan deploy Netlify | `netlify.toml` |
| Data kasus OCR | `tests/ocr/cases.json` |
| Unit test OCR | `tests/unit/ocr-parse.test.js` |

---

# Urutan kerja yang disarankan untuk belajar

1. Baca `index.html` untuk mengenali seluruh elemen UI.
2. Baca `src/main.js` untuk memahami titik awal aplikasi.
3. Baca `src/steps/wizard.js`.
4. Ikuti alur `step1-photo.js` → `step2-crop.js` → `step3-result.js`.
5. Pelajari `src/config/app.js` dan `src/config/template.js`.
6. Masuk ke `src/services/image/` untuk memahami perbaikan foto.
7. Pelajari `src/services/ocr/` untuk memahami OCR.
8. Pelajari `src/services/output/nameplate-image.js` untuk memahami hasil PNG.
9. Jalankan `npm test` dan `npm run test:ocr`.
10. Ubah satu hal kecil, jalankan build, dan amati hasilnya.
