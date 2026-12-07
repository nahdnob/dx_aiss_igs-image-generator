// Tes greyscale adaptif. Jalankan: npm test
import { describe, expect, it } from 'vitest';
import { isRedPlate, lum, pickChannel } from '@/services/image/imaging.js';

/**
 * Gambar sintetis 40×20: latar `bg`, "tulisan" `ink` di 30% piksel, plus noise ±noise.
 * Noise deterministik supaya hasil tes selalu sama.
 */
function plate(bg, ink, noise = 12) {
    const w = 40,
        h = 20,
        d = new Uint8ClampedArray(w * h * 4);
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 - 0.5) * 2 * noise;
    for (let j = 0; j < w * h; j++) {
        const c = j % 10 < 3 ? ink : bg;
        for (let k = 0; k < 3; k++) d[j * 4 + k] = c[k] + rnd();
        d[j * 4 + 3] = 255;
    }
    return { d, w };
}

describe('pickChannel (greyscale adaptif)', () => {
    it('plat hitam-putih biasa → tetap luma', () => {
        const { d, w } = plate([235, 235, 235], [30, 30, 30]);
        expect(pickChannel(d, w).name).toBe('luma');
    });

    it('plat perak dengan cahaya agak kuning → tetap luma (tidak ganti kanal tanpa alasan kuat)', () => {
        const { d, w } = plate([220, 215, 195], [40, 38, 30]);
        expect(pickChannel(d, w).name).toBe('luma');
    });

    it('tulisan biru di plat kuning (luma mirip) → pakai kanal B', () => {
        const bg = [230, 200, 40],
            ink = [120, 120, 200];
        // pastikan memang kasus sulit: beda luma jauh lebih kecil dari beda kanal B
        expect(Math.abs(lum(bg, 0) - lum(ink, 0))).toBeLessThan(70);
        const { d, w } = plate(bg, ink);
        expect(pickChannel(d, w).name).toBe('B');
    });

    it('tulisan hijau tua di plat merah muda → pakai kanal R atau G, bukan luma', () => {
        const { d, w } = plate([250, 170, 190], [60, 140, 70]);
        expect(['R', 'G']).toContain(pickChannel(d, w).name);
    });

    it('hanya menilai area rect; area polos (cuma noise kamera) → tetap luma', () => {
        const { d, w } = plate([230, 200, 40], [120, 120, 200], 25);
        expect(pickChannel(d, w).name).toBe('B'); // seluruh gambar: ada tulisan
        // kolom 3-9 berisi latar saja (noise besar) → tidak ada tulisan untuk dipisah
        expect(pickChannel(d, w, [3, 0, 10, 20]).name).toBe('luma');
    });
});

describe('isRedPlate (plat dicetak merah vs coretan spidol)', () => {
    /** n piksel, `red` di antaranya merah, sisanya putih. */
    const pixels = (n, red) => {
        const d = new Uint8ClampedArray(n * 4);
        for (let j = 0; j < n; j++) d.set(j < red ? [220, 35, 30, 255] : [235, 235, 235, 255], j * 4);
        return d;
    };
    it('pita merah + tulisan merah (±45% merah) → plat merah', () => {
        expect(isRedPlate(pixels(1000, 450))).toBe(true);
    });
    it('plat hitam dengan coretan spidol merah (5%) → bukan plat merah', () => {
        expect(isRedPlate(pixels(1000, 50))).toBe(false);
    });
});

describe('pickChannel dengan keepRed', () => {
    it('tulisan merah di latar putih: tanpa keepRed merah dibuang → tidak ada yang dipisah; dengan keepRed → kanal G/B', () => {
        const w = 40,
            d = new Uint8ClampedArray(w * 20 * 4);
        for (let j = 0; j < w * 20; j++) d.set(j % 10 < 3 ? [220, 35, 30, 255] : [235, 235, 235, 255], j * 4);
        expect(pickChannel(d, w).name).toBe('luma');
        expect(['G', 'B']).toContain(pickChannel(d, w, null, true).name);
    });
});
