// =====================================================================
// KONFIGURASI APLIKASI: kamera, ukuran foto plat, dan OCR
// (isi gambar PNG ada di config/template.js)
// =====================================================================

// ---- foto plat ----
export const PW = 1032; // ukuran foto plat setelah diluruskan (4× ukuran plat di template)
export const PH = 528;
export const PLATE_RATIO = 258 / 132; // rasio lebar:tinggi nameplate (dipakai kotak pemandu kamera)
export const MAX_SOURCE_PX = 2400; // foto besar diperkecil dulu supaya proses ringan
// nilai awal slider kecerahan/kontras/ketajaman ada di index.html

// ---- pembacaan warna plat (services/image/plate-color.js) ----
// area relatif plat 0..1: [x0, y0, x1, y1]
export const COLOR = {
    bandRoi: [0.05, 0.1, 0.75, 0.33], // di dalam pita atas, sedikit menjauh dari tepinya
    inkRoi: [0.03, 0.45, 0.78, 0.63], // baris Part Number (untuk warna tulisan)
};

// ---- OCR (Tesseract.js) ----
// Dibuka lewat http(s): pakai file lokal di folder ocr/ (disalin oleh scripts/copy-ocr.mjs).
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
        code: [0.02, 0.08, 0.8, 0.4], // Customer P/No. (teks putih di pita atas)
        pn: [0.01, 0.44, 0.81, 0.65], // Part Number
        auth: [0.385, 0.64, 0.805, 0.825], // cadangan bila posisi baris auth tidak terdeteksi
    },
};
