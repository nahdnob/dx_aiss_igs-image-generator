// =====================================================================
// PEMBACAAN WARNA NAMEPLATE
// Warna plat = warna pita atas (area tempat Customer P/No.).
// Di dalam pita, tulisan hanya sebagian kecil, jadi yang diambil adalah
// kelompok piksel TERBANYAK (latar pita), bukan rata-rata semua piksel.
// =====================================================================
import { COLOR } from '@/config/app.js';
import { lum, otsu } from './imaging.js';

/**
 * Nama warna (Bahasa Indonesia) dari nilai RGB 0..255.
 * @param {number[]} rgb [r, g, b]
 */
export function colorName([r, g, b]) {
    const mx = Math.max(r, g, b),
        mn = Math.min(r, g, b),
        v = mx / 255, // kecerahan 0..1
        s = mx ? (mx - mn) / mx : 0; // kepekatan warna 0..1
    if (v < 0.25) return 'Hitam';
    if (s < 0.25) return v > 0.8 ? 'Putih' : v < 0.45 ? 'Hitam' : 'Abu-abu';
    let h; // hue 0..360
    if (mx === r) h = (60 * (g - b)) / (mx - mn);
    else if (mx === g) h = 60 * (2 + (b - r) / (mx - mn));
    else h = 60 * (4 + (r - g) / (mx - mn));
    if (h < 0) h += 360;
    if (h < 15 || h >= 345) return 'Merah';
    if (h < 40) return v < 0.55 ? 'Coklat' : 'Oranye';
    if (h < 70) return v < 0.55 ? 'Coklat' : 'Kuning';
    if (h < 165) return 'Hijau';
    if (h < 260) return 'Biru';
    if (h < 290) return 'Ungu';
    return 'Merah muda';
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
 * Baca warna plat dari foto plat yang sudah diluruskan.
 * @param {HTMLCanvasElement} photo
 * @returns {{ name: string, band: number[], ink: number[], inkName: string }}
 *   name = warna plat (pita atas) · inkName = warna tulisan Part Number (informasi tambahan)
 */
export function plateColor(photo) {
    const w = photo.width,
        h = photo.height,
        d = photo.getContext('2d').getImageData(0, 0, w, h).data;
    const px = ([a, b, c, e]) => [Math.round(a * w), Math.round(b * h), Math.round(c * w), Math.round(e * h)];
    const band = groupColor(d, w, px(COLOR.bandRoi), 'major');
    const ink = groupColor(d, w, px(COLOR.inkRoi), 'minor');
    return { name: band ? colorName(band) : '', band, ink, inkName: ink ? colorName(ink) : '' };
}
