// Tes pembacaan warna plat. Jalankan: npm test
import { describe, expect, it } from 'vitest';
import { colorName, groupColor } from '@/services/image/plate-color.js';

describe('colorName', () => {
    it.each([
        [[25, 25, 30], 'Hitam'],
        [[80, 80, 85], 'Hitam'], // hitam yang agak terang karena cahaya
        [[140, 140, 140], 'Abu-abu'],
        [[240, 240, 235], 'Putih'],
        [[225, 30, 25], 'Merah'], // pita plat merah (contoh lapangan)
        [[240, 140, 30], 'Oranye'],
        [[120, 70, 30], 'Coklat'],
        [[235, 210, 40], 'Kuning'],
        [[40, 150, 70], 'Hijau'],
        [[30, 80, 200], 'Biru'],
        [[120, 50, 180], 'Ungu'],
        [[240, 100, 170], 'Merah muda'],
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
