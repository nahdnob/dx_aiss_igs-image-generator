// Tes pembacaan warna plat. Jalankan: npm test
import { describe, expect, it } from 'vitest';
import { colorName, groupColor, whiteBalance } from '@/services/image/plate-color.js';

describe('colorName', () => {
    it.each([
        [[25, 25, 30], 'Hitam'],
        [[60, 60, 65], 'Hitam'], // hitam yang agak terang karena cahaya
        [[140, 140, 140], 'Abu-abu'],
        [[240, 240, 235], 'Putih'],
        [[225, 30, 25], 'Merah'], // pita plat merah (contoh lapangan)
        [[240, 140, 30], 'Oranye'],
        [[120, 70, 30], 'Coklat'],
        [[235, 210, 40], 'Kuning'],
        [[40, 150, 70], 'Hijau'],
        [[30, 80, 200], 'Biru'],
        [[120, 50, 180], 'Ungu'],
        [[245, 160, 200], 'Merah muda'], // terang & pucat
    ])('rgb(%s) → %s', (rgb, name) => {
        expect(colorName(rgb)).toBe(name);
    });
});

/** Gambar 40×10: latar `bg`, "tulisan" `ink` di 25% piksel. */
function band(bg, ink) {
    const w = 40,
        d = new Uint8ClampedArray(w * 10 * 4);
    for (let j = 0; j < w * 10; j++) d.set(j % 4 === 0 ? [...ink, 255] : [...bg, 255], j * 4);
    return { d, w, rect: [0, 0, w, 10] };
}

// Nilai pita dari foto lapangan (samples/), setelah white balance
describe('colorName: foto plat asli', () => {
    it.each([
        [[31, 30, 29], 'Hitam'],
        [[13, 98, 164], 'Biru'],
        [[15, 128, 110], 'Hijau'], // hijau toska (hue 170°)
        [[89, 97, 113], 'Abu-abu'], // abu-abu tua kebiruan
        [[169, 105, 42], 'Oranye'],
        [[113, 102, 151], 'Ungu'], // ungu pucat (hue 254°)
        [[128, 75, 94], 'Merah'], // merah tua / crimson (hue 339°)
        [[252, 8, 1], 'Merah'],
    ])('rgb(%s) → %s', (rgb, name) => {
        expect(colorName(rgb)).toBe(name);
    });
});

describe('whiteBalance', () => {
    it('foto kebiruan: patokan putih dinetralkan, warna pita ikut dikoreksi', () => {
        // plat abu-abu tua di foto kebiruan (samples/grey-plate.jpg): sebelum koreksi terbaca Biru
        expect(colorName([78, 90, 113])).toBe('Biru');
        expect(colorName(whiteBalance([78, 90, 113], [152, 160, 173]))).toBe('Abu-abu');
    });
    it('patokan putih yang keliru (sangat berwarna) dibatasi, tidak mengubah warna berlebihan', () => {
        // patokan "putih" sangat merah → koreksi maksimal 1.5×, bukan 5×
        expect(whiteBalance([100, 100, 100], [250, 50, 50])).toEqual([100, 150, 150]);
    });
});

describe('groupColor', () => {
    it('pita merah bertulisan putih → kelompok terbanyak = merah', () => {
        const { d, w, rect } = band([225, 30, 25], [245, 245, 245]);
        expect(groupColor(d, w, rect, 'major')).toEqual([225, 30, 25]);
    });
    it('pita kuning bertulisan hitam (pita lebih terang dari tulisan) → tetap kuning', () => {
        const { d, w, rect } = band([235, 210, 40], [20, 20, 20]);
        expect(colorName(groupColor(d, w, rect, 'major'))).toBe('Kuning');
    });
    it('minor = warna tulisan', () => {
        const { d, w, rect } = band([240, 240, 240], [225, 30, 25]);
        expect(colorName(groupColor(d, w, rect, 'minor'))).toBe('Merah');
    });
});
