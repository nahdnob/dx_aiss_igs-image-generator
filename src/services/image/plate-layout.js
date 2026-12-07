// =====================================================================
// DETEKSI POSISI BARIS P/No. & AUTHORIZATION PADA FOTO PLAT
// Dipakai untuk kotak merah di gambar output & area baca OCR.
// =====================================================================
import { isRed, isRedPlate, lum, otsu } from './imaging.js';

/**
 * @param {HTMLCanvasElement} photo foto plat yang sudah diluruskan
 * @returns {{pn: Rel, auth: Rel} | null}  Rel = {u0,u1,v0,v1} relatif 0..1
 */
export function plateLayout(photo) {
    // 1. grayscale + Otsu → mask tinta gelap
    const w = photo.width,
        h = photo.height;
    const d = photo.getContext('2d').getImageData(0, 0, w, h).data;
    const hist = new Uint32Array(256),
        g = new Uint8Array(w * h),
        m = new Uint8Array(w * h);
    const keepRed = isRedPlate(d); // plat dicetak merah: pita & tulisan merah ikut dihitung sebagai tinta
    for (let j = 0; j < g.length; j++) {
        const l = !keepRed && isRed(d, j * 4) ? 255 : Math.round(lum(d, j * 4));
        g[j] = l;
        hist[l]++;
    }
    const th = otsu(hist, g.length);
    for (let j = 0; j < m.length; j++) m[j] = g[j] <= th ? 1 : 0;
    const rowSum = (y, x0, x1) => {
        let s = 0;
        for (let x = x0; x < x1; x++) s += m[y * w + x];
        return s;
    };

    // 2. batas bawah pita hitam (Customer P/No.): baris yang >55% gelap di 60% atas
    const bx0 = Math.round(w * 0.02),
        bx1 = Math.round(w * 0.8);
    let top = 0;
    for (let y = 0; y < h * 0.6; y++) if (rowSum(y, bx0, bx1) > (bx1 - bx0) * 0.55) top = y + 1;

    // 3. pita teks di kolom tengah-kanan (lewati DENSO/12V di kiri & huruf besar di kanan)
    const cx0 = Math.round(w * 0.4),
        cx1 = Math.round(w * 0.8),
        rmin = (cx1 - cx0) * 0.03;
    const bands = [];
    for (let y = top + 2; y < h;) {
        if (rowSum(y, cx0, cx1) <= rmin) {
            y++;
            continue;
        }
        let y1 = y;
        while (y1 < h && rowSum(y1, cx0, cx1) > rmin) y1++;
        const last = bands[bands.length - 1];
        if (last && y - last.y1 < h * 0.01) last.y1 = y1;
        else bands.push({ y0: y, y1 });
        y = y1;
    }
    const lines = bands.filter((b) => b.y1 - b.y0 >= h * 0.04);
    if (lines.length < 2) return null;

    // 4. rentang horizontal: kelompokkan kolom bertinta jadi "kata" (jarak > 1.2× tinggi baris = kata baru)
    const words = (b, x0, x1) => {
        const bh = b.y1 - b.y0,
            out = [];
        for (let x = x0; x < x1; x++) {
            let s = 0;
            for (let y = b.y0; y < b.y1; y++) s += m[y * w + x];
            if (s < 2) continue;
            const last = out[out.length - 1];
            if (last && x - last.x1 <= bh * 1.2) last.x1 = x + 1;
            else out.push({ x0: x, x1: x + 1 });
        }
        return out.filter((o) => o.x1 - o.x0 > bh * 0.2);
    };
    const L = Math.round(w * 0.015),
        R = Math.round(w * 0.84);
    const pnW = words(lines[0], L, R),
        auW = words(lines[1], L, R);
    if (!pnW.length || !auW.length) return null;

    // 5. hasil relatif (0..1): P/No. = seluruh baris 1, auth = kata terakhir baris 2 (setelah "12V")
    const rel = (x0, x1, b) => ({ u0: x0 / w, u1: x1 / w, v0: b.y0 / h, v1: b.y1 / h });
    return {
        pn: rel(pnW[0].x0, pnW[pnW.length - 1].x1, lines[0]),
        auth: rel(auW[auW.length - 1].x0, auW[auW.length - 1].x1, lines[1]),
    };
}
