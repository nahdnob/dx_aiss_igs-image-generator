// =====================================================================
// MENYIAPKAN POTONGAN GAMBAR UNTUK OCR
// region: crop biasa · inkMask/authBoxes: segmentasi per karakter · maskCanvas: render 1 karakter
// =====================================================================
import { boxBlur, CHANNELS, isRed, otsu, pickChannel } from '@/services/image/imaging.js';

/**
 * Crop area (relatif plat 0..1) → greyscale adaptif (kanal terbaik), diperbesar, diberi margin putih.
 * @param {{invert?: boolean, scale?: number, binar?: boolean, keepRed?: boolean, channel?: string}} [o]
 *   invert = balik warna (tulisan terang di pita gelap) · binar = hitam-putih Otsu ·
 *   keepRed = plat dicetak merah: di area biasa merah = tulisan. Di area invert (pita atas)
 *   merah = LATAR di belakang tulisan putih, jadi tetap dibuang seperti biasa. ·
 *   channel = paksa kanal greyscale ('luma', 'R', 'G', 'B'); default dipilih otomatis
 */
export function region(src, rx0, ry0, rx1, ry1, { invert = false, scale = 2, binar = false, keepRed = false, channel } = {}) {
    const PW = src.width,
        PH = src.height;
    const sx = rx0 * PW,
        sy = ry0 * PH,
        sw = (rx1 - rx0) * PW,
        sh = (ry1 - ry0) * PH;
    const c = document.createElement('canvas');
    c.width = Math.round(sw * scale) + 40;
    c.height = Math.round(sh * scale) + 40;
    const x = c.getContext('2d');
    x.fillStyle = invert ? '#000' : '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(src, sx, sy, sw, sh, 20, 20, sw * scale, sh * scale);
    const im = x.getImageData(0, 0, c.width, c.height),
        d = im.data,
        redInk = keepRed && !invert;
    // kanal dinilai dari isi crop saja, tanpa margin 20px
    const ch = CHANNELS.find((k) => k.name === channel) || pickChannel(d, c.width, [20, 20, c.width - 20, c.height - 20], redInk);
    c.dataset.channel = ch.name;
    for (let i = 0; i < d.length; i += 4) {
        let l = !redInk && isRed(d, i) ? (invert ? 0 : 255) : ch.get(d, i);
        if (invert) l = 255 - l;
        d[i] = d[i + 1] = d[i + 2] = l;
    }
    if (binar) {
        const hist = new Uint32Array(256);
        for (let i = 0; i < d.length; i += 4) hist[d[i] | 0]++;
        const th = otsu(hist, d.length / 4);
        for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = d[i] > th ? 255 : 0;
    }
    x.putImageData(im, 0, 0);
    return c;
}

/** Area baca auth dari hasil plateLayout + margin. */
export function authRoi(layout, fallback, PW, PH) {
    if (!layout) return fallback;
    const a = layout.auth,
        bh = a.v1 - a.v0,
        mx = ((bh * PH) / PW) * 0.8;
    return [Math.max(0, a.u0 - mx), Math.max(0, a.v0 - bh * 0.35), Math.min(1, a.u1 + mx), Math.min(1, a.v1 + bh * 0.35)];
}

/** Crop + ratakan cahaya + Otsu → mask tinta (1 = tinta). keepRed: lihat region(). */
export function inkMask(src, roi, scale, keepRed = false) {
    const PW = src.width,
        PH = src.height;
    // 1. crop + greyscale adaptif
    const [rx0, ry0, rx1, ry1] = roi;
    const sx = rx0 * PW,
        sy = ry0 * PH,
        sw = (rx1 - rx0) * PW,
        sh = (ry1 - ry0) * PH;
    const w = Math.round(sw * scale),
        h = Math.round(sh * scale);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data,
        g = new Float32Array(w * h),
        ch = pickChannel(d, w, null, keepRed);
    for (let j = 0; j < g.length; j++) g[j] = !keepRed && isRed(d, j * 4) ? 255 : ch.get(d, j * 4);
    // 2. ratakan cahaya: kurangi background lokal (radius besar supaya stroke tidak ikut hilang)
    const r = Math.max(8, h >> 1),
        bg = boxBlur(boxBlur(g, w, h, r), w, h, r);
    const hist = new Uint32Array(256),
        nv = new Uint8Array(w * h);
    for (let j = 0; j < g.length; j++) {
        const v = Math.max(0, Math.min(255, Math.round(g[j] - bg[j] + 200)));
        nv[j] = v;
        hist[v]++;
    }
    // 3. Otsu → mask
    const th = otsu(hist, g.length),
        m = new Uint8Array(w * h);
    for (let j = 0; j < m.length; j++) m[j] = nv[j] <= th ? 1 : 0;
    return { m, w, h, g: nv, th, channel: ch.name };
}

/** Kotak per karakter dari mask tinta, atau null bila tidak ketemu. */
export function authBoxes(mk) {
    const { m, w, h } = mk;
    // 1. proyeksi baris → pita teks dengan tinta terbanyak
    const rows = new Array(h).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rows[y] += m[y * w + x];
    const rmin = w * 0.03;
    let band = null;
    for (let y = 0; y < h;) {
        if (rows[y] <= rmin) {
            y++;
            continue;
        }
        let y1 = y,
            s = 0;
        while (y1 < h && rows[y1] > rmin) {
            s += rows[y1];
            y1++;
        }
        if (!band || s > band.s) band = { y0: y, y1, s };
        y = y1;
    }
    if (!band || band.y1 - band.y0 < h * 0.2) return null;
    const { y0, y1 } = band,
        bh = y1 - y0;

    // 2. proyeksi kolom → run per karakter
    const cols = new Array(w).fill(0);
    for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) cols[x] += m[y * w + x];
    const cmin = Math.max(1, bh * 0.04);
    let runs = [];
    for (let x = 0; x < w;) {
        if (cols[x] < cmin) {
            x++;
            continue;
        }
        let x1 = x,
            s = 0;
        while (x1 < w && cols[x1] >= cmin) {
            s += cols[x1];
            x1++;
        }
        runs.push({ x0: x, x1, s });
        x = x1;
    }

    // 3. buang noise, gabung karakter yang terputus
    runs = runs.filter((r) => r.s > bh * bh * 0.03 && r.x1 - r.x0 > bh * 0.06);
    for (let i = 0; i < runs.length - 1;) {
        const a = runs[i],
            b = runs[i + 1];
        if (b.x0 - a.x1 < bh * 0.05 && b.x1 - a.x0 < bh * 0.7) runs.splice(i, 2, { x0: a.x0, x1: b.x1, s: a.s + b.s });
        else i++;
    }
    if (!runs.length) return null;

    // 4. pecah run yang terlalu lebar (karakter menempel) di kolom tinta paling sedikit
    const ws = runs.map((r) => r.x1 - r.x0).sort((a, b) => a - b),
        med = ws[ws.length >> 1];
    const out = [];
    for (const r of runs) {
        const rw = r.x1 - r.x0,
            k = rw > med * 1.6 ? Math.max(2, Math.round(rw / med)) : 1;
        let a = r.x0;
        for (let j = 1; j < k; j++) {
            const ideal = Math.round(r.x0 + (rw * j) / k),
                win = Math.round(med * 0.25);
            let cut = ideal;
            for (let x = ideal - win; x <= ideal + win; x++) if (cols[x] < cols[cut]) cut = x;
            out.push({ x0: a, x1: cut });
            a = cut;
        }
        out.push({ x0: a, x1: r.x1 });
    }

    // 5. potongan sempit di tepi ROI = sisa karakter lain → buang
    const boxes = out.filter((b) => !((b.x0 <= 1 || b.x1 >= w - 1) && b.x1 - b.x0 < med * 0.6));

    // 6. batas vertikal rapat per karakter
    return boxes.map((b) => {
        let t = y1,
            u = y0;
        for (let y = y0; y < y1; y++)
            for (let x = b.x0; x < b.x1; x++)
                if (m[y * w + x]) {
                    if (y < t) t = y;
                    if (y >= u) u = y + 1;
                }
        return { x0: b.x0, x1: b.x1, y0: t < u ? t : y0, y1: t < u ? u : y1 };
    });
}

/** Mask → hitam di atas putih (atau grayscale ternormalisasi), tinggi seragam, opsional ditebalkan / dilebarkan. */
export function maskCanvas(mk, b, { pad = 20, targetH = 48, stretch = 1, thick = 0, gray = false } = {}) {
    const { m, w, h, g, th } = mk,
        bw = Math.max(1, b.x1 - b.x0),
        bh = Math.max(1, b.y1 - b.y0);
    const t = document.createElement('canvas');
    t.width = bw;
    t.height = bh;
    const tx = t.getContext('2d'),
        im = tx.createImageData(bw, bh),
        d = im.data;
    for (let y = 0; y < bh; y++)
        for (let x = 0; x < bw; x++) {
            let v;
            if (gray) v = Math.max(0, Math.min(255, ((g[(b.y0 + y) * w + b.x0 + x] - th + 30) * 255) / 90));
            else {
                let ink = 0;
                for (let dy = -thick; dy <= thick && !ink; dy++)
                    for (let dx = -thick; dx <= thick && !ink; dx++) {
                        const X = b.x0 + x + dx,
                            Y = b.y0 + y + dy;
                        if (X >= 0 && Y >= 0 && X < w && Y < h && m[Y * w + X]) ink = 1;
                    }
                v = ink ? 0 : 255;
            }
            const o = (y * bw + x) * 4;
            d[o] = d[o + 1] = d[o + 2] = v;
            d[o + 3] = 255;
        }
    tx.putImageData(im, 0, 0);
    const k = targetH / bh,
        cw = Math.round(bw * k * stretch),
        ch = Math.round(bh * k);
    const c = document.createElement('canvas');
    c.width = cw + pad * 2;
    c.height = ch + pad * 2;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high';
    x.drawImage(t, pad, pad, cw, ch);
    return c;
}
