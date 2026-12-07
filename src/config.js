// =====================================================================
// KONFIGURASI — semua angka/teks yang mungkin berubah dikumpulkan di sini
// =====================================================================

// ---- font gambar output ----
export const FONT = 'Arial, "Liberation Sans", Helvetica, sans-serif';
export const FCOND = '"RC", "Arial Narrow", Arial, sans-serif';

// ---- ukuran ----
export const SCALE = 2; // output = W×SCALE × H×SCALE = 1596 × 934 px
export const W = 798; // ukuran kanvas logis
export const H = 467;
export const PW = 1032; // ukuran foto plat setelah diluruskan (4× PLATE)
export const PH = 528;
export const PLATE_RATIO = 258 / 132; // rasio lebar:tinggi nameplate (dipakai kotak pemandu kamera)

// ---- template gambar output ----
export const TEMPLATE = {
    checkpoint: 1, // nomor titik cek: tampil di lingkaran & di nama file (mis. 1800-1.png)
    title: 'Nameplate',
    notes: [
        'Nameplate tidak terlepas, terbalik, miring, geser, double, atau bubble.',
        'P/No. Denso benar sesuai kanban. Terbaca jelas, tidak gores, tidak berbayang, tidak ada material asing',
        'Authorization number benar, terbaca jelas, tidak gores, tidak berbayang, tidak ada material asing',
    ],
    plate: { x: 248, y: 211, w: 258, h: 132 }, // posisi nameplate besar di kanvas
    ecuArea: { x: 8, y: 172, w: 230, h: 190 }, // area gambar ECU default
    ecuUserArea: { x: 12, y: 176, w: 222, h: 182 }, // area bila ECU diganti foto sendiri
    // posisi oval nameplate kecil, relatif terhadap gambar ECU (0..1), diputar 180°
    ecuLabel: { cx: 0.325, cy: 0.376, w: 0.26, h: 0.165, rot: Math.PI },
    // kotak merah default bila baris teks tidak terdeteksi: [x, y, w, h]
    defaultBoxes: { pn: [253.5, 272, 198.5, 22], au: [351, 297, 101, 21] },
};

export const COL = {
    frame: '#1f1e2a',
    blue: '#a0cff6',
    orange: '#ffcc99',
    red: '#e00000',
    tri: '#bfe3e3',
};

// ---- penyesuaian gambar (nilai awal slider ada di index.html) ----
export const MAX_SOURCE_PX = 2400; // foto besar diperkecil dulu supaya proses ringan

// ---- OCR (Tesseract.js) ----
// Dibuka lewat http(s): pakai file lokal di folder ocr/ (hasil "npm run build:online").
// Dibuka langsung dari file (file://): ambil dari CDN, butuh internet.
const IS_HTTP = typeof location !== 'undefined' && /^https?:/.test(location.protocol);
const rel = (p) => new URL(p, location.href).href;
export const OCR = {
    isHttp: IS_HTTP,
    paths: IS_HTTP
        ? {
              script: 'ocr/tesseract.min.js',
              workerPath: rel('ocr/worker.min.js'),
              corePath: rel('ocr/core'),
              langPath: rel('ocr/lang'),
          }
        : {
              script: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
              workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
              corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',
              langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int',
          },
    whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-',
    // area baca (relatif plat 0..1): [x0, y0, x1, y1]
    roi: {
        code: [0.02, 0.08, 0.8, 0.4], // kode atas (teks putih di pita hitam)
        pn: [0.01, 0.44, 0.81, 0.65], // Part Number
        auth: [0.385, 0.64, 0.805, 0.825], // cadangan bila posisi baris auth tidak terdeteksi
    },
};
