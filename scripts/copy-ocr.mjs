// Salin file Tesseract (worker, core wasm, data bahasa) ke folder tujuan
// supaya versi PWA membaca teks dari file sendiri, tanpa CDN, dan bisa offline.
// Pakai: node scripts/copy-ocr.mjs pwa-public/ocr   (otomatis lewat "npm run build:pwa")
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';

const NM = 'node_modules';
const OUT = process.argv[2] || 'pwa-public/ocr';
const core = `${NM}/tesseract.js-core`;
const need = [
    `${NM}/tesseract.js/dist/tesseract.min.js`,
    `${NM}/tesseract.js/dist/worker.min.js`,
    core,
    `${NM}/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz`,
];
for (const p of need) {
    if (!existsSync(p)) {
        console.error(`Tidak ditemukan: ${p}\nJalankan "npm install" dulu.`);
        process.exit(1);
    }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/core`, { recursive: true });
mkdirSync(`${OUT}/lang`, { recursive: true });
cpSync(need[0], `${OUT}/tesseract.min.js`);
cpSync(need[1], `${OUT}/worker.min.js`);
// cukup varian LSTM (createWorker('eng', 1) = OEM 1 = LSTM): ±13 MB, bukan 33 MB
cpSync(core, `${OUT}/core`, {
    recursive: true,
    filter: (src) => src === core || /-lstm\.(js|wasm|wasm\.js)$/.test(src),
});
cpSync(need[3], `${OUT}/lang/eng.traineddata.gz`);
console.log(`File OCR disalin ke ${OUT}/`);
