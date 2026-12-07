// =====================================================================
// OLAH CITRA DASAR: blur, ambang Otsu, perjelas gambar
// =====================================================================

/** Tanda merah (spidol/stiker) diabaikan saat membaca teks. */
export const isRed = (d, i) => d[i] > d[i + 1] + 60 && d[i] > d[i + 2] + 60;
/** Kecerahan piksel (luma). */
export const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

/** Blur kotak separable (horizontal lalu vertikal). src = Float32Array w×h. */
export function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(src.length),
        out = new Float32Array(src.length);
    for (let y = 0; y < h; y++) {
        let acc = 0;
        const row = y * w;
        for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) {
            tmp[row + x] = acc / (2 * r + 1);
            acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
        }
    }
    for (let x = 0; x < w; x++) {
        let acc = 0;
        for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) {
            out[y * w + x] = acc / (2 * r + 1);
            acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
        }
    }
    return out;
}

/** Ambang terbaik pemisah tinta vs background dari histogram 256 bin. */
export function otsu(hist, tot) {
    let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0,
        wB = 0,
        best = 0,
        th = 128;
    for (let t = 0; t < 256; t++) {
        wB += hist[t];
        if (!wB) continue;
        const wF = tot - wB;
        if (!wF) break;
        sB += t * hist[t];
        const mB = sB / wB,
            mF = (sum - sB) / wF,
            v = wB * wF * (mB - mF) ** 2;
        if (v > best) {
            best = v;
            th = t;
        }
    }
    return th;
}

/**
 * Perjelas foto plat: auto levels + kecerahan/kontras + unsharp mask.
 * @param {ImageData} raw
 * @param {number} bright  -60..60
 * @param {number} contrast persen (100 = normal)
 * @param {number} sharp   persen (0 = mati)
 */
export function enhance(raw, bright, contrast, sharp) {
    const pw = raw.width,
        ph = raw.height,
        n = pw * ph,
        d = raw.data,
        hist = new Uint32Array(256);
    // 1. auto levels: buang 0.5% piksel tergelap & terterang
    for (let i = 0; i < n; i++) hist[lum(d, i * 4) | 0]++;
    let lo = 0,
        hi = 255,
        acc = 0;
    for (let i = 0; i < 256; i++) {
        acc += hist[i];
        if (acc > n * 0.005) {
            lo = i;
            break;
        }
    }
    acc = 0;
    for (let i = 255; i >= 0; i--) {
        acc += hist[i];
        if (acc > n * 0.005) {
            hi = i;
            break;
        }
    }
    const span = Math.max(30, hi - lo);
    // 2. blur per channel untuk unsharp mask
    const blur =
        sharp > 0
            ? [0, 1, 2].map((c) => {
                  const ch = new Float32Array(n);
                  for (let i = 0; i < n; i++) ch[i] = d[i * 4 + c];
                  return boxBlur(boxBlur(ch, pw, ph, 2), pw, ph, 1);
              })
            : null;
    // 3. gabungkan semua
    const out = new ImageData(pw, ph),
        od = out.data,
        cf = contrast / 100,
        amt = sharp / 100;
    for (let i = 0; i < n; i++) {
        for (let c = 0; c < 3; c++) {
            let v = d[i * 4 + c];
            if (blur) v += amt * (v - blur[c][i]);
            v = ((v - lo) * 255) / span;
            v = (v - 128) * cf + 128 + bright;
            od[i * 4 + c] = v < 0 ? 0 : v > 255 ? 255 : v;
        }
        od[i * 4 + 3] = 255;
    }
    return out;
}
