// Isi halaman tests/ocr/ocr-check.html, dipakai scripts/test-ocr.mjs (npm run test:ocr).
// Bisa juga dibuka manual saat npm run dev: http://localhost:5173/tests/ocr/ocr-check.html  (opsional ?only=blue,green)
// Sengaja file terpisah, bukan <script> di dalam HTML: script inline lewat "html-proxy" Vite
// yang di Windows kadang gagal ditemukan (halaman macet di status "running").
//
// Alurnya sama dengan aplikasi:
//   foto → warp() 4 titik (langkah 2) → enhance() slider bawaan → plateLayout → OCR, dan warna dari foto sebelum enhance.
const out = document.getElementById('out');
const only = (new URLSearchParams(location.search).get('only') || '').split(',').filter(Boolean);
// path file OCR di config/app.js relatif terhadap alamat halaman → pura-pura berada di root
history.replaceState(null, '', '/');
window.onerror = (m) => (out.textContent = 'ERR ' + m);
window.onunhandledrejection = (e) => (out.textContent = 'ERR ' + (e.reason && (e.reason.stack || e.reason)));

const { PW, PH, MAX_SOURCE_PX } = await import('/src/config/app.js');
const { warp } = await import('/src/services/image/warp.js');
const { enhance } = await import('/src/services/image/imaging.js');
const { plateLayout } = await import('/src/services/image/plate-layout.js');
const { plateColor } = await import('/src/services/image/plate-color.js');
const { readPlate } = await import('/src/services/ocr/index.js');

// nilai awal slider langkah 3 (index.html)
const SLIDER = { bright: 0, contrast: 115, sharp: 90 };

const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: true })];
};

const { cases } = await (await fetch('/tests/ocr/cases.json')).json();
const res = [];
for (const k of cases) {
    if (only.length && !only.some((o) => k.file.includes(o))) continue;
    const img = new Image();
    img.src = '/samples/' + k.file;
    try {
        await img.decode();
    } catch {
        res.push({ file: k.file, missing: true });
        continue;
    }
    let raw;
    if (k.corners) {
        // langkah 1: foto besar diperkecil seperti di aplikasi, titik ikut diskalakan
        const s = Math.min(1, MAX_SOURCE_PX / Math.max(img.naturalWidth, img.naturalHeight));
        const [src, sx] = canvas(Math.round(img.naturalWidth * s), Math.round(img.naturalHeight * s));
        sx.drawImage(img, 0, 0, src.width, src.height);
        raw = warp(
            src,
            k.corners.map(([x, y]) => [x * s, y * s]),
            PW,
            PH,
        );
    } else {
        const [, x] = canvas(PW, PH);
        x.drawImage(img, 0, 0, PW, PH);
        raw = x.getImageData(0, 0, PW, PH);
    }
    const [photo, px] = canvas(PW, PH);
    px.putImageData(enhance(raw, SLIDER.bright, SLIDER.contrast, SLIDER.sharp), 0, 0);
    const t0 = performance.now();
    const col = plateColor(raw);
    const r = await readPlate(photo, plateLayout(photo), () => {});
    res.push({
        file: k.file,
        got: { color: col.name, code: r.code, pn: r.pn, auth: r.auth },
        expect: k.expect,
        info: `warna rgb(${col.band}) · ${Math.round(performance.now() - t0)} ms`,
        raw: r.raw,
    });
}
out.textContent = 'DONE ' + JSON.stringify(res);
