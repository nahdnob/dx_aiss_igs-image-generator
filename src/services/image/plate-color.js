// =====================================================================
// PEMBACAAN WARNA NAMEPLATE
// Warna plat = warna pita atas (area tempat Customer P/No.).
// Di dalam pita, tulisan hanya sebagian kecil, jadi yang diambil adalah
// kelompok piksel TERBANYAK (latar pita), bukan rata-rata semua piksel.
//
// Dua hal penting (ditemukan dari foto lapangan):
// 1. Baca dari foto SEBELUM diperjelas. enhance() menaikkan kontras per kanal
//    sehingga warna bergeser (oranye jadi merah, ungu & abu-abu jadi biru).
// 2. White balance: kamera sering memberi rona biru/kuning. Latar putih di bawah
//    pita dipakai sebagai patokan "putih", lalu semua kanal dikoreksi.
// =====================================================================
import { COLOR } from '@/config/app.js';
import { lum, otsu } from './imaging.js';

/**
 * Nama warna (Bahasa Indonesia) dari nilai RGB 0..255.
 * Batas hue disetel dari foto plat asli: biru 206°, hijau toska 170°, ungu 254°,
 * merah tua 339°, oranye 29°; abu-abu tua kecerahan 0.44, hitam 0.12.
 * @param {number[]} rgb [r, g, b]
 */
export function colorName([r, g, b]) {
    const mx = Math.max(r, g, b),
        mn = Math.min(r, g, b),
        v = mx / 255, // kecerahan 0..1
        s = mx ? (mx - mn) / mx : 0; // kepekatan warna 0..1
    if (v < 0.2) return 'Hitam';
    if (s < 0.25) return v > 0.8 ? 'Putih' : v < 0.3 ? 'Hitam' : 'Abu-abu';
    let h; // hue 0..360
    if (mx === r) h = (60 * (g - b)) / (mx - mn);
    else if (mx === g) h = 60 * (2 + (b - r) / (mx - mn));
    else h = 60 * (4 + (r - g) / (mx - mn));
    if (h < 0) h += 360;
    if (h < 15 || h >= 320) return v > 0.75 && s < 0.5 ? 'Merah muda' : 'Merah';
    if (h < 40) return v < 0.55 ? 'Coklat' : 'Oranye';
    if (h < 70) return v < 0.55 ? 'Coklat' : 'Kuning';
    if (h < 185) return 'Hijau';
    if (h < 235) return 'Biru';
    if (h < 290) return 'Ungu';
    return 'Merah muda';
}

/** Batas koreksi white balance per kanal, supaya patokan putih yang keliru tidak merusak warna. */
const WB_MIN = 0.7,
    WB_MAX = 1.5;

/**
 * Koreksi warna memakai patokan putih: kanal yang kurang di patokan putih dinaikkan.
 * @param {number[]} rgb warna yang dikoreksi
 * @param {number[]} white rata-rata warna area yang seharusnya putih
 */
export function whiteBalance(rgb, white) {
    const m = Math.max(...white);
    return rgb.map((c, i) => {
        const k = Math.min(WB_MAX, Math.max(WB_MIN, m / Math.max(1, white[i])));
        return Math.min(255, Math.round(c * k));
    });
}

/**
 * Pisah piksel di area jadi 2 kelompok (gelap/terang, ambang Otsu),
 * lalu kembalikan rata-rata RGB kelompok terbanyak (major) atau tersedikit (minor).
 * @param {Uint8ClampedArray} d data piksel RGBA
 * @param {number} w lebar gambar
 * @param {number[]} rect [x0, y0, x1, y1] dalam piksel
 * @param {'major'|'minor'} which
 * @returns {number[]|null} [r, g, b]
 */
export function groupColor(d, w, [x0, y0, x1, y1], which = 'major') {
    const hist = new Uint32Array(256);
    let tot = 0;
    for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
            hist[lum(d, (y * w + x) * 4) | 0]++;
            tot++;
        }
    if (!tot) return null;
    const th = otsu(hist, tot);
    const acc = [
        [0, 0, 0, 0], // gelap: r, g, b, jumlah
        [0, 0, 0, 0], // terang
    ];
    for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
            const i = (y * w + x) * 4,
                a = acc[(lum(d, i) | 0) <= th ? 0 : 1]; // dibulatkan sama seperti saat mengisi histogram
            a[0] += d[i];
            a[1] += d[i + 1];
            a[2] += d[i + 2];
            a[3]++;
        }
    const [dark, light] = acc;
    let pick = dark[3] >= light[3] ? dark : light;
    if (which === 'minor') pick = pick === dark ? light : dark;
    if (!pick[3]) pick = pick === dark ? light : dark;
    return pick.slice(0, 3).map((v) => Math.round(v / pick[3]));
}

/**
 * Baca warna plat dari foto plat yang sudah diluruskan, SEBELUM diperjelas (lihat catatan di atas).
 * @param {ImageData} img
 * @returns {{ name: string, band: number[], white: number[], ink: number[], inkName: string }}
 *   name = warna plat (pita atas, setelah white balance) · band = warna pita setelah koreksi ·
 *   white = patokan putih · inkName = warna tulisan Part Number (informasi tambahan)
 */
export function plateColor(img) {
    const { data: d, width: w, height: h } = img;
    const px = ([a, b, c, e]) => [Math.round(a * w), Math.round(b * h), Math.round(c * w), Math.round(e * h)];
    const rawBand = groupColor(d, w, px(COLOR.bandRoi), 'major');
    const white = groupColor(d, w, px(COLOR.inkRoi), 'major'); // latar putih baris Part Number
    const rawInk = groupColor(d, w, px(COLOR.inkRoi), 'minor');
    if (!rawBand) return { name: '', band: null, white, ink: null, inkName: '' };
    const band = white ? whiteBalance(rawBand, white) : rawBand;
    const ink = rawInk && white ? whiteBalance(rawInk, white) : rawInk;
    return { name: colorName(band), band, white, ink, inkName: ink ? colorName(ink) : '' };
}
